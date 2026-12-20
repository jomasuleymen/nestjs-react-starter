import StringUtils from '@common/utils/string.utils';
import type { RequestUser } from '@common/request-context';
import type { Prisma } from '@generated/prisma/client';
import type { CustomerStatus } from '@generated/prisma/enums';
import { PrismaService } from '@infra/database/prisma.service';
import { customerScope, recheckActor } from '@modules/access/policy';
import { AuditService } from '@modules/audit/audit.service';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  dbStatus,
  publicStatus,
  type AssigneeSearchDto,
  type ChangeCustomerStatusDto,
  type CreateCustomerDto,
  type CustomerDto,
  type CustomerSearchDto,
  type UpdateCustomerDto,
} from './dto/customer.dto';

const assigneeSelect = { id: true, firstName: true, lastName: true } as const;
const select = {
  id: true,
  name: true,
  email: true,
  company: true,
  phone: true,
  notes: true,
  status: true,
  assignee: { select: assigneeSelect },
  createdAt: true,
  updatedAt: true,
} as const satisfies Prisma.CustomerSelect;

function displayName(user: { firstName: string; lastName: string }) {
  return [user.lastName, user.firstName].join(' ');
}

function toDto(row: Prisma.CustomerGetPayload<{ select: typeof select }>): CustomerDto {
  const { assignee, status, ...fields } = row;
  return {
    ...fields,
    status: publicStatus[status],
    assigneeId: assignee.id,
    assigneeName: displayName(assignee),
  };
}

function profile(dto: UpdateCustomerDto) {
  return {
    name: dto.name,
    email: dto.email,
    ...(dto.company !== undefined && { company: dto.company || null }),
    ...(dto.phone !== undefined && { phone: dto.phone || null }),
    ...(dto.notes !== undefined && { notes: dto.notes || null }),
  };
}

function event(actorId: string, entityId: string, action: string) {
  return { actorId, entityId, action, category: 'BUSINESS', entityType: 'Customer' } as const;
}

function notFound() {
  return new NotFoundException('Клиент не найден');
}

function assertChanged(count: number) {
  if (count !== 1) throw new ConflictException('Данные клиента изменились. Обновите страницу.');
}

function statusAction(from: CustomerStatus, to: CustomerStatus) {
  if (to === 'ARCHIVED') return 'customers.archive';
  if (from === 'ARCHIVED') return 'customers.restore';
  return 'customers.update';
}

function listFilter(
  user: RequestUser,
  { q, assigneeId, createdFrom, createdBefore }: CustomerSearchDto,
): Prisma.CustomerWhereInput {
  const where: Prisma.CustomerWhereInput = { AND: [customerScope(user, 'customers.view')] };
  if (q) {
    const text = { contains: StringUtils.escapeLike(q), mode: 'insensitive' } as const;
    where.OR = [{ name: text }, { email: text }, { phone: text }, { company: text }];
  }
  if (assigneeId) where.assigneeId = assigneeId;
  if (createdFrom || createdBefore)
    where.createdAt = {
      ...(createdFrom && { gte: new Date(createdFrom) }),
      ...(createdBefore && { lt: new Date(createdBefore) }),
    };
  return where;
}

@Injectable()
export class CustomersService {
  constructor(
    private readonly db: PrismaService,
    private readonly audit: AuditService,
  ) {}

  list(user: RequestUser, query: CustomerSearchDto) {
    const { page, size, status, sort, order } = query;
    const base = listFilter(user, query);
    const where = status === 'all' ? base : { AND: [base, { status: dbStatus[status] }] };
    const orderBy: Prisma.CustomerOrderByWithRelationInput =
      sort === 'company' ? { company: { sort: order, nulls: 'last' } } : { [sort]: order };
    return this.db.$transaction(
      async (tx) => {
        const rows = await tx.customer.findMany({
          where,
          orderBy: [orderBy, { id: 'asc' }],
          skip: (page - 1) * size,
          take: size,
          select,
        });
        const total = await tx.customer.count({ where });
        const counts = user.effectiveActions['customers.statistics']
          ? { all: 0, active: 0, archived: 0, lead: 0 }
          : null;
        if (counts) {
          const groups = await tx.customer.groupBy({
            by: ['status'],
            where: { AND: [base, customerScope(user, 'customers.statistics')] },
            _count: true,
          });
          for (const group of groups) {
            counts[publicStatus[group.status]] = group._count;
            counts.all += group._count;
          }
        }
        return { items: rows.map(toDto), total, counts };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  async detail(user: RequestUser, id: string) {
    const row = await this.db.customer.findFirst({
      where: { id, AND: [customerScope(user, 'customers.view')] },
      select,
    });
    if (!row) throw notFound();
    return toDto(row);
  }

  async assignees(user: RequestUser, purpose: AssigneeSearchDto['purpose']) {
    const view = customerScope(user, 'customers.view');
    if (purpose === 'assign') customerScope(user, 'customers.assign');
    const rows = await this.db.user.findMany({
      where: purpose === 'assign' ? { status: 'ACTIVE' } : { customers: { some: view } },
      select: assigneeSelect,
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }, { id: 'asc' }],
    });
    return rows.map((row) => ({ id: row.id, name: displayName(row) }));
  }

  history(user: RequestUser, id: string, page: number, size: number) {
    return this.db.$transaction(
      async (tx) => {
        const row = await tx.customer.findFirst({
          where: {
            id,
            AND: [
              customerScope(user, 'customers.view'),
              customerScope(user, 'customers.history.view'),
            ],
          },
          select: { id: true },
        });
        if (!row) throw notFound();
        return this.audit.history(tx, 'Customer', row.id, page, size);
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  create(user: RequestUser, dto: CreateCustomerDto) {
    return this.db.$transaction(
      async (tx) => {
        const actor = await recheckActor(tx, user);
        if (actor.effectiveActions['customers.create'] !== 'ALLOW') throw new ForbiddenException();
        const row = await tx.customer.create({
          data: {
            ...profile(dto),
            status: dbStatus[dto.status],
            createdBy: actor.id,
            updatedBy: actor.id,
            assigneeId: actor.id,
            assignedBy: actor.id,
          },
          select,
        });
        await this.audit.record(tx, {
          ...event(actor.id, row.id, 'customers.create'),
          changes: { status: dto.status, assigneeId: actor.id },
        });
        // The creator is always the initial assignee, including for OWN grants.
        const view = actor.effectiveActions['customers.view'];
        return view === 'ALL' || view === 'OWN' ? toDto(row) : undefined;
      },
      { isolationLevel: 'Serializable' },
    );
  }

  private async writable(
    tx: Prisma.TransactionClient,
    actor: RequestUser,
    id: string,
    action: 'customers.update' | 'customers.assign' | 'customers.delete',
  ) {
    const scope = [customerScope(actor, 'customers.view'), customerScope(actor, action)];
    const row = await tx.customer.findFirst({
      where: { id, AND: scope },
      select: {
        id: true,
        assigneeId: true,
        updatedAt: true,
        ...(action === 'customers.update' && {
          name: true,
          email: true,
          company: true,
          phone: true,
          notes: true,
        }),
      },
    });
    if (!row) throw notFound();
    return {
      row,
      where: { id, AND: scope, assigneeId: row.assigneeId, updatedAt: row.updatedAt },
    };
  }

  update(user: RequestUser, id: string, dto: UpdateCustomerDto) {
    return this.db.$transaction(
      async (tx) => {
        const actor = await recheckActor(tx, user);
        const { row, where } = await this.writable(tx, actor, id, 'customers.update');
        const data = profile(dto);
        const result = await tx.customer.updateMany({
          where,
          data: { ...data, updatedBy: actor.id },
        });
        assertChanged(result.count);
        const fields = (['name', 'email', 'company', 'phone', 'notes'] as const).filter(
          (key) => data[key] !== undefined && data[key] !== row[key],
        );
        await this.audit.record(tx, {
          ...event(actor.id, row.id, 'customers.update'),
          changes: { fields },
        });
        const saved = await tx.customer.findFirst({
          where: { id, AND: [customerScope(actor, 'customers.view')] },
          select,
        });
        if (!saved) throw notFound();
        return toDto(saved);
      },
      { isolationLevel: 'Serializable' },
    );
  }

  assign(user: RequestUser, id: string, assigneeId: string) {
    return this.db.$transaction(
      async (tx) => {
        const actor = await recheckActor(tx, user);
        const { row, where } = await this.writable(tx, actor, id, 'customers.assign');
        if (row.assigneeId === assigneeId)
          throw new ConflictException('Клиент уже назначен этому сотруднику');
        const target = await tx.user.findFirst({
          where: { id: assigneeId, status: 'ACTIVE' },
          select: { id: true },
        });
        if (!target) throw new ConflictException('Сотрудник недоступен для назначения');
        const result = await tx.customer.updateMany({
          where,
          data: { assigneeId, assignedAt: new Date(), assignedBy: actor.id, updatedBy: actor.id },
        });
        assertChanged(result.count);
        await this.audit.record(tx, {
          ...event(actor.id, row.id, 'customers.assign'),
          changes: { from: row.assigneeId, to: assigneeId },
        });
      },
      { isolationLevel: 'Serializable' },
    );
  }

  remove(user: RequestUser, id: string) {
    return this.db.$transaction(
      async (tx) => {
        const actor = await recheckActor(tx, user);
        const { row, where } = await this.writable(tx, actor, id, 'customers.delete');
        const result = await tx.customer.deleteMany({ where });
        assertChanged(result.count);
        await this.audit.record(tx, event(actor.id, row.id, 'customers.delete'));
      },
      { isolationLevel: 'Serializable' },
    );
  }

  changeStatus(user: RequestUser, { ids, status, reason }: ChangeCustomerStatusDto) {
    return this.db.$transaction(
      async (tx) => {
        const actor = await recheckActor(tx, user);
        const view = customerScope(actor, 'customers.view');
        const where = { id: { in: ids }, AND: [view] };
        const rows = await tx.customer.findMany({
          where,
          select: { id: true, status: true, assigneeId: true, updatedAt: true },
        });
        if (rows.length !== ids.length) throw notFound();
        const next = dbStatus[status];
        const changes = rows.filter((row) => row.status !== next);
        if (!changes.length) throw new ConflictException('Статус уже установлен');
        const result = await tx.customer.updateMany({
          where: {
            AND: [view],
            OR: changes.map((row) => ({
              ...row,
              AND: [customerScope(actor, statusAction(row.status, next))],
            })),
          },
          data: { status: next, updatedBy: actor.id },
        });
        // A row outside the operation scope rolls the entire batch back.
        if (result.count !== changes.length) throw notFound();
        await this.audit.recordMany(
          tx,
          changes.map((row) => ({
            ...event(actor.id, row.id, statusAction(row.status, next)),
            reason,
            changes: { from: publicStatus[row.status], to: status },
          })),
        );
        return (await tx.customer.findMany({ where, select })).map(toDto);
      },
      { isolationLevel: 'Serializable' },
    );
  }
}
