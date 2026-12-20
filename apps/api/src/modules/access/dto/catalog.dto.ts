import { GrantLevel, OverrideEffect } from '@generated/prisma/enums';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';
import { ACTION_KEYS, levelsFor } from '@starter/access';
import { expiresAt, GrantDto, reason, roles } from './access.dto';

const key = z
  .string()
  .trim()
  .toLowerCase()
  .max(64)
  .regex(/^[a-z][a-z0-9_.-]*$/);
const fields = {
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).nullish(),
  reason,
};
const id = z.uuid().toLowerCase();
const permissionIds = z
  .array(id)
  .refine((ids) => new Set(ids).size === ids.length, 'Разрешения не должны повторяться');
const grants = z
  .array(
    z
      .strictObject({ actionKey: z.enum(ACTION_KEYS), grantLevel: z.enum(GrantLevel) })
      .refine(({ actionKey, grantLevel }) => levelsFor(actionKey).includes(grantLevel), {
        path: ['grantLevel'],
        message: 'Недопустимый уровень доступа',
      }),
  )
  .refine(
    (items) => new Set(items.map((item) => item.actionKey)).size === items.length,
    'Действия не должны повторяться',
  );

export const createRoleSchema = z
  .strictObject({ key, ...fields, permissionIds })
  .meta({ id: 'CreateRoleDto' });
export const createPermissionSchema = z
  .strictObject({ key, ...fields, grants })
  .meta({ id: 'CreatePermissionDto' });
export const updateRoleSchema = createRoleSchema
  .omit({ key: true })
  .partial()
  .refine(
    (input) =>
      input.name !== undefined ||
      input.description !== undefined ||
      input.permissionIds !== undefined,
    'Укажите изменения',
  )
  .refine((input) => !input.permissionIds || input.reason, {
    path: ['reason'],
    message: 'Укажите причину изменения разрешений',
  })
  .meta({ id: 'UpdateRoleDto' });
export const updatePermissionSchema = createPermissionSchema
  .omit({ key: true })
  .partial()
  .refine(
    (input) =>
      input.name !== undefined || input.description !== undefined || input.grants !== undefined,
    'Укажите изменения',
  )
  .refine((input) => !input.grants || input.reason, {
    path: ['reason'],
    message: 'Укажите причину изменения действий',
  })
  .meta({ id: 'UpdatePermissionDto' });
export const deleteGroupSchema = z.strictObject({ reason }).meta({ id: 'DeleteGroupDto' });

const effect = z.enum([...Object.values(OverrideEffect), 'INHERIT'] as const);
export const setOverrideSchema = z
  .strictObject({ effect, expiresAt, reason })
  .meta({ id: 'SetOverrideDto' });

export const previewSchema = z
  .strictObject({
    userId: id.optional(),
    roles: roles.optional(),
    override: z.strictObject({ actionKey: z.enum(ACTION_KEYS), effect, expiresAt }).optional(),
    roleId: id.optional(),
    permissionIds: permissionIds.optional(),
    permissionId: id.optional(),
    grants: grants.optional(),
  })
  .refine((input) => {
    const { userId, roles, override, roleId, permissionIds, permissionId, grants } = input;
    if (Boolean(roleId) !== Boolean(permissionIds) || Boolean(permissionId) !== Boolean(grants))
      return false;
    if ((roles || override) && !userId) return false;
    return [roles, override, roleId, permissionId].filter(Boolean).length === 1;
  }, 'Укажите одно изменение для предварительного просмотра')
  .meta({ id: 'PreviewAccessDto' });

export type CreateRoleDto = z.infer<typeof createRoleSchema>;
export type UpdateRoleDto = z.infer<typeof updateRoleSchema>;
export type CreatePermissionDto = z.infer<typeof createPermissionSchema>;
export type UpdatePermissionDto = z.infer<typeof updatePermissionSchema>;
export type DeleteGroupDto = z.infer<typeof deleteGroupSchema>;
export type SetOverrideDto = z.infer<typeof setOverrideSchema>;
export type PreviewAccessDto = z.infer<typeof previewSchema>;

export class PermissionDto {
  id: string;
  key: string;
  name: string;
  @ApiProperty({ type: String, nullable: true })
  description: string | null;
  grants: GrantDto[];
}
