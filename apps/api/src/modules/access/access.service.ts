import { fieldError } from '@common/http/validation';
import type { RequestUser } from '@common/request-context';
import type { Prisma } from '@generated/prisma/client';
import { PrismaService, serializable } from '@infra/database/prisma.service';
import { AuditService } from '@modules/audit/audit.service';
import { Injectable } from '@nestjs/common';
import { isActionKey, levelsFor } from './actions';
import type { AccessDto, RoleDto, SetRolesDto } from './dto/access.dto';
import { ensureActiveAdmin, evaluate, loadPolicy, requireAdmin, roleSelect } from './policy';

type Policy = Awaited<ReturnType<typeof loadPolicy>>;

const roleFields = {
  id: true,
  key: true,
  name: true,
  description: true,
  permissions: { select: { permissionId: true }, orderBy: { permissionId: 'asc' } },
} satisfies Prisma.RoleSelect;

function toRole({
  permissions,
  ...role
}: Prisma.RoleGetPayload<{ select: typeof roleFields }>): RoleDto {
  return { ...role, permissionIds: permissions.map(({ permissionId }) => permissionId) };
}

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
    if (role.key === 'admin' && expiresAt)
      throw fieldError('roles', 'Назначение администратора должно быть бессрочным');
    return { role, expiresAt: deadline(expiresAt, now) };
  });
}

function assignmentIds(roles: Policy['roles']) {
  return roles.map(({ role, expiresAt }) => ({ roleId: role.id, expiresAt }));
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

  async listRoles(): Promise<RoleDto[]> {
    const roles = await this.prisma.role.findMany({ select: roleFields, orderBy: { name: 'asc' } });
    return roles.map(toRole);
  }

  getAccess(actor: RequestUser, userId: string) {
    return serializable(this.prisma, async (tx) => {
      await requireAdmin(tx, actor);
      const now = new Date();
      return describe(await loadPolicy(tx, userId, now), now, 1);
    });
  }

  setRoles(actor: RequestUser, userId: string, input: SetRolesDto) {
    return serializable(this.prisma, async (tx) => {
      await requireAdmin(tx, actor);
      const now = new Date();
      const { roles } = await loadPolicy(tx, userId, now);
      const next = await assignments(tx, input.roles, now);
      const wasAdmin = roles.some(({ role }) => role.key === 'admin');
      const isAdmin = next.some(({ role }) => role.key === 'admin');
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
        changes: { before, after },
      });
    });
  }
}
