import { ActionKey, GrantLevel, type AuthResponseDto, type AuthUserDto } from '@starter/api-client';
import { z } from 'zod';

import { accessToken } from '@api/http';

const actions = z
  .partialRecord(z.enum(ActionKey), z.enum(GrantLevel))
  .refine((values) =>
    Object.entries(values).every(([action, level]) =>
      action.startsWith('customers.') && action !== 'customers.create'
        ? level === 'OWN' || level === 'ALL'
        : level === 'ALLOW',
    ),
  );

export const authUserSchema = z.object({
  id: z.string().min(1),
  login: z.string().min(1),
  roles: z.array(z.object({ key: z.string().min(1), name: z.string().min(1) })),
  effectiveActions: actions,
}) satisfies z.ZodType<AuthUserDto>;

export const loginResponseSchema = z.object({
  accessToken,
  user: authUserSchema,
}) satisfies z.ZodType<AuthResponseDto>;
