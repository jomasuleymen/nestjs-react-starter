import { z } from 'zod';

export const loginSchema = z
  .strictObject({
    login: z
      .string({ error: 'Должно быть строкой' })
      .min(3, 'Минимальная длина: 3 символа')
      .max(50, 'Максимальная длина: 50 символов'),
    password: z
      .string({ error: 'Должно быть строкой' })
      .min(1, 'Введите пароль')
      .max(128, 'Максимальная длина: 128 символов'),
  })
  .meta({ id: 'LoginDto' });

export type LoginDto = z.infer<typeof loginSchema>;
