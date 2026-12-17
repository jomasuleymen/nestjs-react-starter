import { UserRole, type AuthResponseDto, type AuthUserDto } from '@starter/api-client';
import { z } from 'zod';

import { accessToken } from '@api/http';

export const authUserSchema = z.object({
  id: z.string().min(1),
  login: z.string().min(1),
  role: z.enum(UserRole),
}) satisfies z.ZodType<AuthUserDto>;

export const loginResponseSchema = z.object({
  accessToken,
  user: authUserSchema,
}) satisfies z.ZodType<AuthResponseDto>;
