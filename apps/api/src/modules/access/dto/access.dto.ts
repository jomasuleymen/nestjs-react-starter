import { GrantLevel, OverrideEffect } from '@generated/prisma/enums';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';
import { ACTION_KEYS, type ActionKey, type EffectiveActions } from '@starter/access';

export const reason = z.string().trim().min(1).max(1000);
export const expiresAt = z.iso.datetime().nullish();
export const roles = z
  .array(z.strictObject({ roleId: z.uuid().toLowerCase(), expiresAt }))
  .refine(
    (items) => new Set(items.map(({ roleId }) => roleId)).size === items.length,
    'Роли не должны повторяться',
  );

export const setRolesSchema = z
  .strictObject({
    roles,
    reason: reason.optional(),
  })
  .meta({ id: 'SetRolesDto' });
export type SetRolesDto = z.infer<typeof setRolesSchema>;

export class RoleDto {
  id: string;
  key: string;
  name: string;
  @ApiProperty({ type: String, nullable: true })
  description: string | null;
  permissionIds: string[];
}

class AssignmentDto {
  roleId: string;
  @ApiProperty({ type: Date, nullable: true })
  expiresAt: Date | null;
}

class OverrideDto {
  @ApiProperty({ enum: [...ACTION_KEYS], enumName: 'ActionKey' })
  actionKey: ActionKey;
  @ApiProperty({ enum: OverrideEffect, enumName: 'OverrideEffect' })
  effect: OverrideEffect;
  @ApiProperty({ type: Date, nullable: true })
  expiresAt: Date | null;
}

export class GrantDto {
  @ApiProperty({ enum: [...ACTION_KEYS], enumName: 'ActionKey' })
  actionKey: ActionKey;
  @ApiProperty({ enum: GrantLevel, enumName: 'GrantLevel' })
  grantLevel: GrantLevel;
}

class SourceDto extends GrantDto {
  roleId: string;
  permissionId: string;
}

class ExpirationDto {
  expiresAt: Date;
  @ApiProperty({
    type: 'object',
    additionalProperties: { $ref: '#/components/schemas/GrantLevel' },
  })
  effectiveActions: EffectiveActions;
}

export class AccessDto {
  assignments: AssignmentDto[];
  overrides: OverrideDto[];
  sources: SourceDto[];
  expirations: ExpirationDto[];
  affectedUsers: number;
  @ApiProperty({
    type: 'object',
    additionalProperties: { $ref: '#/components/schemas/GrantLevel' },
  })
  effectiveActions: EffectiveActions;
}
