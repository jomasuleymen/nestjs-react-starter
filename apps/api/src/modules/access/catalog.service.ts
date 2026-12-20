import { fieldError } from '@common/http/validation';
import type { RequestUser } from '@common/request-context';
import type { Prisma } from '@generated/prisma/client';
import { PrismaService, serializable } from '@infra/database/prisma.service';
import { AuditService } from '@modules/audit/audit.service';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ADMIN_ROLE, isActionKey, levelsFor } from '@starter/access';
import type {
  CreatePermissionDto,
  CreateRoleDto,
  UpdatePermissionDto,
  UpdateRoleDto,
} from './dto/catalog.dto';
import { requireAdmin } from './policy';

const fields = { id: true, key: true, name: true, description: true } as const;
const roleFields = {
  ...fields,
  permissions: { select: { permissionId: true }, orderBy: { permissionId: 'asc' } },
} satisfies Prisma.RoleSelect;
const permissionFields = {
  ...fields,
  actions: { select: { actionKey: true, grantLevel: true }, orderBy: { actionKey: 'asc' } },
} satisfies Prisma.PermissionSelect;

function toRole({ permissions, ...role }: Prisma.RoleGetPayload<{ select: typeof roleFields }>) {
  return { ...role, permissionIds: permissions.map(({ permissionId }) => permissionId) };
}

function toPermission({
  actions,
  ...permission
}: Prisma.PermissionGetPayload<{ select: typeof permissionFields }>) {
  const grants: CreatePermissionDto['grants'] = [];
  for (const { actionKey, grantLevel } of actions) {
    if (isActionKey(actionKey) && levelsFor(actionKey).includes(grantLevel))
      grants.push({ actionKey, grantLevel });
  }
  return { ...permission, grants };
}

export function editable(key: string) {
  if (key === ADMIN_ROLE)
    throw new ConflictException('Системную роль администратора нельзя изменить');
}

export async function permissionsById(tx: Prisma.TransactionClient, ids: string[]) {
  const permissions = await tx.permission.findMany({
    where: { id: { in: ids } },
    select: { id: true, actions: permissionFields.actions },
  });
  if (permissions.length !== ids.length) throw fieldError('permissionIds', 'Разрешение не найдено');
  return permissions;
}

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listRoles() {
    const roles = await this.prisma.role.findMany({ select: roleFields, orderBy: { name: 'asc' } });
    return roles.map(toRole);
  }

  async getRole(id: string, db: Prisma.TransactionClient = this.prisma) {
    const role = await db.role.findUnique({ where: { id }, select: roleFields });
    if (!role) throw new NotFoundException('Роль не найдена');
    return toRole(role);
  }

  async listPermissions() {
    const permissions = await this.prisma.permission.findMany({
      select: permissionFields,
      orderBy: { name: 'asc' },
    });
    return permissions.map(toPermission);
  }

  async getPermission(id: string, db: Prisma.TransactionClient = this.prisma) {
    const permission = await db.permission.findUnique({ where: { id }, select: permissionFields });
    if (!permission) throw new NotFoundException('Разрешение не найдено');
    return toPermission(permission);
  }

  saveRole(actor: RequestUser, input: CreateRoleDto | (UpdateRoleDto & { id: string })) {
    return serializable(this.prisma, async (tx) => {
      await requireAdmin(tx, actor);
      const before = 'id' in input ? await this.getRole(input.id, tx) : null;
      if (before) editable(before.key);
      if ('key' in input) editable(input.key);
      const { permissionIds, name, description, reason } = input;
      if (permissionIds) await permissionsById(tx, permissionIds);
      const permissions = permissionIds?.map((permissionId) => ({ permissionId }));
      const row =
        'id' in input
          ? await tx.role.update({
              where: { id: input.id },
              data: {
                name,
                description,
                permissions: permissions ? { deleteMany: {}, create: permissions } : undefined,
              },
              select: roleFields,
            })
          : await tx.role.create({
              data: {
                key: input.key,
                name: input.name,
                description,
                createdBy: actor.id,
                permissions: { create: permissions },
              },
              select: roleFields,
            });
      const after = toRole(row);
      await this.audit.record(tx, {
        category: 'ADMINISTRATION',
        action: before ? 'roles.update' : 'roles.create',
        actorId: actor.id,
        entityType: 'Role',
        entityId: row.id,
        reason,
        changes: { before, after },
      });
      return after;
    });
  }

  savePermission(
    actor: RequestUser,
    input: CreatePermissionDto | (UpdatePermissionDto & { id: string }),
  ) {
    return serializable(this.prisma, async (tx) => {
      await requireAdmin(tx, actor);
      const before = 'id' in input ? await this.getPermission(input.id, tx) : null;
      const { grants, name, description, reason } = input;
      const row =
        'id' in input
          ? await tx.permission.update({
              where: { id: input.id },
              data: {
                name,
                description,
                actions: grants ? { deleteMany: {}, create: grants } : undefined,
              },
              select: permissionFields,
            })
          : await tx.permission.create({
              data: {
                key: input.key,
                name: input.name,
                description,
                createdBy: actor.id,
                actions: { create: grants },
              },
              select: permissionFields,
            });
      const after = toPermission(row);
      await this.audit.record(tx, {
        category: 'ADMINISTRATION',
        action: before ? 'permissions.update' : 'permissions.create',
        actorId: actor.id,
        entityType: 'Permission',
        entityId: row.id,
        reason,
        changes: { before, after },
      });
      return after;
    });
  }

  deleteRole(actor: RequestUser, id: string, reason: string) {
    return serializable(this.prisma, async (tx) => {
      await requireAdmin(tx, actor);
      const before = await this.getRole(id, tx);
      editable(before.key);
      const expired = await tx.userRoleAssignment.deleteMany({
        where: { roleId: id, expiresAt: { lte: new Date() } },
      });
      if (await tx.userRoleAssignment.count({ where: { roleId: id } }))
        throw new ConflictException('Роль назначена сотрудникам');
      await tx.rolePermission.deleteMany({ where: { roleId: id } });
      await tx.role.delete({ where: { id }, select: { id: true } });
      await this.audit.record(tx, {
        category: 'ADMINISTRATION',
        action: 'roles.delete',
        actorId: actor.id,
        entityType: 'Role',
        entityId: id,
        reason,
        changes: { before, expiredAssignments: expired.count },
      });
    });
  }

  deletePermission(actor: RequestUser, id: string, reason: string) {
    return serializable(this.prisma, async (tx) => {
      await requireAdmin(tx, actor);
      const before = await this.getPermission(id, tx);
      if (await tx.rolePermission.count({ where: { permissionId: id } }))
        throw new ConflictException('Разрешение используется в ролях');
      await tx.permissionAction.deleteMany({ where: { permissionId: id } });
      await tx.permission.delete({ where: { id }, select: { id: true } });
      await this.audit.record(tx, {
        category: 'ADMINISTRATION',
        action: 'permissions.delete',
        actorId: actor.id,
        entityType: 'Permission',
        entityId: id,
        reason,
        changes: { before },
      });
    });
  }
}
