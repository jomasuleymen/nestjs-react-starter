import StringUtils from '@common/utils/string.utils';
import { fieldError } from '@common/http/validation';
import type { RequestUser } from '@common/request-context';
import type { Prisma, TokenPurpose, UserStatus } from '@generated/prisma/client';
import { PrismaService, serializable } from '@infra/database/prisma.service';
import { ensureActiveAdmin, requireAdmin } from '@modules/access/policy';
import { AuditService } from '@modules/audit/audit.service';
import { AuthSessionService } from '@modules/auth/auth-session.service';
import { CredentialService } from '@modules/auth/credential.service';
import { ConflictException, Injectable } from '@nestjs/common';
import type { UserDto, UserProfileDto, UserSearchDto, UserStatusDto } from './dto/user.dto';

function membership(now: Date) {
  return { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] };
}
function profile(now: Date) {
  return {
    id: true,
    login: true,
    email: true,
    firstName: true,
    lastName: true,
    middleName: true,
    employeeNumber: true,
    phone: true,
    status: true,
    createdAt: true,
    updatedAt: true,
    lastLoginAt: true,
    roles: {
      where: membership(now),
      select: { role: { select: { key: true, name: true } } },
      orderBy: { role: { key: 'asc' } },
    },
  } satisfies Prisma.UserSelect;
}
function project({
  roles,
  ...user
}: Prisma.UserGetPayload<{ select: ReturnType<typeof profile> }>): UserDto {
  return { ...user, roles: roles.map((item) => item.role) };
}

const transitions: Record<UserStatus, UserStatus[]> = {
  PENDING: ['DEACTIVATED'],
  ACTIVE: ['BLOCKED', 'DEACTIVATED'],
  BLOCKED: ['ACTIVE', 'DEACTIVATED'],
  DEACTIVATED: ['PENDING'],
};

@Injectable()
export class UsersService {
  constructor(
    private readonly db: PrismaService,
    private readonly audit: AuditService,
    private readonly credentials: CredentialService,
    private readonly sessions: AuthSessionService,
  ) {}

  async list({ q, order, sort, page, size, status, roleId }: UserSearchDto) {
    const now = new Date();
    const match = { contains: q && StringUtils.escapeLike(q), mode: 'insensitive' as const };
    const where: Prisma.UserWhereInput = {
      status,
      roles: roleId ? { some: { roleId, ...membership(now) } } : undefined,
      OR: q
        ? [
            { login: match },
            { email: match },
            { firstName: match },
            { lastName: match },
            { middleName: match },
            { employeeNumber: match },
          ]
        : undefined,
    };
    const orderBy: Prisma.UserOrderByWithRelationInput[] =
      sort === 'name' ? [{ lastName: order }, { firstName: order }] : [{ [sort]: order }];
    const [rows, total] = await this.db.$transaction(
      [
        this.db.user.findMany({
          where,
          select: profile(now),
          orderBy: [...orderBy, { id: order }],
          skip: (page - 1) * size,
          take: size,
        }),
        this.db.user.count({ where }),
      ],
      { isolationLevel: 'RepeatableRead' },
    );
    return { items: rows.map(project), total };
  }

  async get(id: string) {
    return project(
      await this.db.user.findUniqueOrThrow({ where: { id }, select: profile(new Date()) }),
    );
  }

  create(actor: RequestUser, data: UserProfileDto) {
    return serializable(this.db, async (tx) => {
      await requireAdmin(tx, actor);
      const user = project(
        await tx.user.create({
          data: { ...data, createdBy: actor.id, statusChangedBy: actor.id },
          select: profile(new Date()),
        }),
      );
      await this.audit.record(tx, {
        category: 'ADMINISTRATION',
        actorId: actor.id,
        entityType: 'User',
        entityId: user.id,
        action: 'users.create',
        changes: { status: user.status },
      });
      const link = await this.credentials.issue(tx, user.id, actor.id, 'ACTIVATION');
      return { user, link };
    });
  }

  update(actor: RequestUser, id: string, data: UserProfileDto) {
    return serializable(this.db, async (tx) => {
      await requireAdmin(tx, actor);
      const before = await tx.user.findUniqueOrThrow({
        where: { id },
        select: profile(new Date()),
      });
      const fields = (Object.keys(data) as (keyof UserProfileDto)[]).filter(
        (k) => data[k] !== before[k],
      );
      const user = project(
        await tx.user.update({ where: { id }, data, select: profile(new Date()) }),
      );
      await this.audit.record(tx, {
        category: 'ADMINISTRATION',
        actorId: actor.id,
        entityType: 'User',
        entityId: id,
        action: 'users.update',
        changes: { fields },
      });
      return user;
    });
  }

  changeStatus(actor: RequestUser, id: string, { status, reason }: UserStatusDto) {
    return serializable(this.db, async (tx) => {
      await requireAdmin(tx, actor);
      const current = await tx.user.findUniqueOrThrow({ where: { id }, select: { status: true } });
      if (!transitions[current.status].includes(status))
        throw new ConflictException('Недопустимый переход статуса');
      if (status === 'BLOCKED' && !reason) throw fieldError('reason', 'Укажите причину блокировки');
      const returning = status === 'PENDING';
      const suspended = status === 'BLOCKED' || status === 'DEACTIVATED';
      await tx.user.update({
        where: { id, status: current.status },
        data: {
          status,
          statusChangedBy: actor.id,
          statusChangedAt: new Date(),
          ...(returning ? { passwordHash: null, activatedAt: null, passwordChangedAt: null } : {}),
        },
        select: { id: true },
      });
      if (suspended) await ensureActiveAdmin(tx);
      const metadata: Prisma.InputJsonObject = suspended
        ? {
            revokedSessions: (await tx.session.deleteMany({ where: { userId: id } })).count,
            revokedLinks: (await tx.userToken.deleteMany({ where: { userId: id } })).count,
          }
        : {};
      if (returning) {
        const live = { userId: id, ...membership(new Date()) };
        const roles = await tx.userRoleAssignment.count({ where: live });
        const overrides = await tx.userActionOverride.count({ where: live });
        if (roles || overrides)
          throw new ConflictException(
            'Перед возвратом удалите предыдущие роли и исключения на вкладке доступа',
          );
      }
      await this.audit.record(tx, {
        category: 'ADMINISTRATION',
        actorId: actor.id,
        entityType: 'User',
        entityId: id,
        action: 'users.status',
        changes: { from: current.status, to: status },
        reason,
        metadata,
      });
      const link = returning ? await this.credentials.issue(tx, id, actor.id, 'ACTIVATION') : null;
      return { link };
    });
  }

  issue(actor: RequestUser, id: string, purpose: TokenPurpose) {
    return serializable(this.db, async (tx) => {
      await requireAdmin(tx, actor);
      return { link: await this.credentials.issue(tx, id, actor.id, purpose) };
    });
  }

  revoke(actor: RequestUser, id: string, sessionId: string, reason?: string) {
    return serializable(this.db, async (tx) => {
      await requireAdmin(tx, actor);
      await this.sessions.revoke(tx, sessionId, id, actor.id, { reason });
    });
  }

  history(id: string, page: number, size: number) {
    return this.db.$transaction(
      async (tx) => {
        await tx.user.findUniqueOrThrow({ where: { id }, select: { id: true } });
        return this.audit.history(tx, 'User', id, page, size);
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
}
