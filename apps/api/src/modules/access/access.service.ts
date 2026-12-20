import { fieldError } from '@common/http/validation';
import type { RequestUser } from '@common/request-context';
import type { Prisma } from '@generated/prisma/client';
import { PrismaService, serializable } from '@infra/database/prisma.service';
import { AuditService } from '@modules/audit/audit.service';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ADMIN_ROLE, isActionKey, levelsFor } from '@starter/access';
import { editable, permissionsById } from './catalog.service';
import type { PreviewAccessDto, SetOverrideDto } from './dto/catalog.dto';
import type { AccessDto, SetRolesDto } from './dto/access.dto';
import { ensureActiveAdmin, evaluate, loadPolicy, requireAdmin, roleSelect } from './policy';

type Policy = Awaited<ReturnType<typeof loadPolicy>>;

function deadline(value: string | null | undefined, now: Date) {
  if (!value) return null;
  const date = new Date(value);
  if (date <= now) throw fieldError('expiresAt', 'Срок действия должен быть в будущем');
  return date;
}

async function assignments(tx: Prisma.TransactionClient, input: SetRolesDto['roles'], now: Date) {
  const roles = await tx.role.findMany({
    where: { id: { in: input.map(({ roleId }) => roleId) } },
    select: roleSelect,
  });
  const byId = new Map(roles.map((role) => [role.id, role]));
  return input.map(({ roleId, expiresAt }) => {
    const role = byId.get(roleId);
    if (!role) throw fieldError('roles', 'Роль не найдена');
    if (role.key === ADMIN_ROLE && expiresAt)
      throw fieldError('roles', 'Назначение администратора должно быть бессрочным');
    return { role, expiresAt: deadline(expiresAt, now) };
  });
}

function auditAssignment({ roleId, expiresAt }: AccessDto['assignments'][number]) {
  return { roleId, expiresAt: expiresAt?.toISOString() ?? null };
}

function assignmentIds(roles: Policy['roles']) {
  return roles.map(({ role, expiresAt }) => ({ roleId: role.id, expiresAt }));
}

function overrideChange(
  policy: Policy,
  actionKey: string,
  { effect, expiresAt }: Omit<SetOverrideDto, 'reason'>,
  now: Date,
) {
  if (policy.roles.some(({ role }) => role.key === ADMIN_ROLE))
    throw new ConflictException('Назначения администратора нельзя переопределить');
  if (!isActionKey(actionKey)) throw fieldError('actionKey', 'Неизвестное действие');
  if (effect === 'INHERIT') {
    if (expiresAt) throw fieldError('expiresAt', 'Наследование не имеет срока действия');
    return null;
  }
  if (effect !== 'DENY' && !levelsFor(actionKey).includes(effect))
    throw fieldError('effect', 'Недопустимый уровень доступа');
  return { actionKey, effect, expiresAt: deadline(expiresAt, now) };
}

async function previewGroup(
  tx: Prisma.TransactionClient,
  policy: Policy,
  input: PreviewAccessDto,
  now: Date,
) {
  const { roleId, permissionIds, permissionId, grants } = input;
  let filter: Prisma.RoleWhereInput;
  if (roleId && permissionIds) {
    const role = await tx.role.findUnique({ where: { id: roleId }, select: { key: true } });
    if (!role) throw new NotFoundException('Роль не найдена');
    editable(role.key);
    const permissions = await permissionsById(tx, permissionIds);
    const assignment = policy.roles.find(({ role }) => role.id === roleId);
    if (assignment) assignment.role.permissions = permissions.map((permission) => ({ permission }));
    filter = { id: roleId };
  } else if (permissionId && grants) {
    if (!(await tx.permission.findUnique({ where: { id: permissionId }, select: { id: true } })))
      throw new NotFoundException('Разрешение не найдено');
    for (const { role } of policy.roles) {
      for (const { permission } of role.permissions) {
        if (permission.id === permissionId) permission.actions = grants;
      }
    }
    filter = { permissions: { some: { permissionId } } };
  } else {
    return 1;
  }
  return tx.user.count({
    where: {
      status: { not: 'DEACTIVATED' },
      roles: {
        some: { role: filter, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        none: { role: { key: ADMIN_ROLE }, expiresAt: null },
      },
    },
  });
}

function describe(policy: Policy, now: Date, affectedUsers: number): AccessDto {
  const sources: AccessDto['sources'] = [];
  for (const { role } of policy.roles) {
    for (const { permission } of role.permissions) {
      for (const { actionKey, grantLevel } of permission.actions) {
        if (isActionKey(actionKey) && levelsFor(actionKey).includes(grantLevel)) {
          sources.push({ roleId: role.id, permissionId: permission.id, actionKey, grantLevel });
        }
      }
    }
  }
  const overrides: AccessDto['overrides'] = [];
  for (const { actionKey, effect, expiresAt } of policy.overrides) {
    if (isActionKey(actionKey)) overrides.push({ actionKey, effect, expiresAt });
  }
  const dates = new Set<number>();
  for (const { expiresAt } of [...policy.roles, ...overrides]) {
    if (expiresAt) dates.add(expiresAt.getTime());
  }
  const expirations = [...dates]
    .sort((a, b) => a - b)
    .map((time) => {
      const expiresAt = new Date(time);
      return { expiresAt, effectiveActions: evaluate(policy, expiresAt).effectiveActions };
    });
  return {
    assignments: assignmentIds(policy.roles),
    overrides,
    sources,
    expirations,
    affectedUsers,
    effectiveActions: evaluate(policy, now).effectiveActions,
  };
}

@Injectable()
export class AccessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  getAccess(actor: RequestUser, userId: string) {
    return this.preview(actor, { userId });
  }

  preview(actor: RequestUser, input: PreviewAccessDto) {
    return serializable(this.prisma, async (tx) => {
      await requireAdmin(tx, actor);
      const now = new Date();
      const policy: Policy = input.userId
        ? await loadPolicy(tx, input.userId, now)
        : { roles: [], overrides: [] };
      if (input.roles) policy.roles = await assignments(tx, input.roles, now);
      if (input.override) {
        const { actionKey } = input.override;
        const change = overrideChange(policy, actionKey, input.override, now);
        policy.overrides = policy.overrides.filter((item) => item.actionKey !== actionKey);
        if (change) policy.overrides.push(change);
      }
      const affectedUsers = await previewGroup(tx, policy, input, now);
      return describe(policy, now, affectedUsers);
    });
  }

  setOverride(actor: RequestUser, userId: string, actionKey: string, input: SetOverrideDto) {
    return serializable(this.prisma, async (tx) => {
      await requireAdmin(tx, actor);
      const now = new Date();
      const policy = await loadPolicy(tx, userId, now);
      const change = overrideChange(policy, actionKey, input, now);
      const previous = policy.overrides.find((item) => item.actionKey === actionKey);
      if (change) {
        const data = { effect: change.effect, expiresAt: change.expiresAt, updatedBy: actor.id };
        await tx.userActionOverride.upsert({
          where: { userId_actionKey: { userId, actionKey } },
          create: { userId, actionKey, ...data },
          update: data,
          select: { actionKey: true },
        });
      } else {
        await tx.userActionOverride.deleteMany({ where: { userId, actionKey } });
      }
      await this.audit.record(tx, {
        category: 'ADMINISTRATION',
        action: 'users.override',
        actorId: actor.id,
        entityType: 'User',
        entityId: userId,
        reason: input.reason,
        changes: {
          actionKey,
          effect: input.effect,
          expiresAt: change?.expiresAt?.toISOString() ?? null,
          previous: previous
            ? { effect: previous.effect, expiresAt: previous.expiresAt?.toISOString() ?? null }
            : null,
        },
      });
    });
  }

  setRoles(actor: RequestUser, userId: string, input: SetRolesDto) {
    return serializable(this.prisma, async (tx) => {
      await requireAdmin(tx, actor);
      const now = new Date();
      const { roles } = await loadPolicy(tx, userId, now);
      const next = await assignments(tx, input.roles, now);
      const wasAdmin = roles.some(({ role }) => role.key === ADMIN_ROLE);
      const isAdmin = next.some(({ role }) => role.key === ADMIN_ROLE);
      if (wasAdmin !== isAdmin && !input.reason)
        throw fieldError('reason', 'Укажите причину изменения прав администратора');

      const before = assignmentIds(roles);
      const after = assignmentIds(next);
      const existing = new Map(
        before.map(({ roleId, expiresAt }) => [roleId, expiresAt?.getTime() ?? null]),
      );
      const unchanged = after
        .filter(({ roleId, expiresAt }) => existing.get(roleId) === (expiresAt?.getTime() ?? null))
        .map(({ roleId }) => roleId);
      const keep = new Set(unchanged);
      const added = after.filter(({ roleId }) => !keep.has(roleId));
      await tx.userRoleAssignment.deleteMany({ where: { userId, roleId: { notIn: unchanged } } });
      if (added.length)
        await tx.userRoleAssignment.createMany({
          data: added.map((assignment) => ({ ...assignment, userId, assignedBy: actor.id })),
        });
      if (wasAdmin && !isAdmin) await ensureActiveAdmin(tx);
      await this.audit.record(tx, {
        category: 'ADMINISTRATION',
        action: 'users.roles',
        actorId: actor.id,
        entityType: 'User',
        entityId: userId,
        reason: input.reason,
        changes: { from: before.map(auditAssignment), to: after.map(auditAssignment) },
      });
    });
  }
}
