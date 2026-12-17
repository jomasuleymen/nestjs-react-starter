import { z } from 'zod';

import { ApiError } from './api.error';

export const accessToken = z.string().trim().min(1);

export function parseResponse<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ApiError('Сервер вернул некорректный ответ.', { kind: 'contract' });
  }
  return result.data;
}
