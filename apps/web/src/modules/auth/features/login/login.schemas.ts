import { LoginDtoSchema } from '@starter/api-client';
import { z } from 'zod/mini';

export const { login, password } = LoginDtoSchema.properties;

export const loginSchema = z.object({
  login: z
    .string()
    .check(
      z.trim(),
      z.minLength(login.minLength, `Минимальная длина логина — ${login.minLength}`),
      z.maxLength(login.maxLength, `Максимальная длина логина — ${login.maxLength}`),
    ),
  password: z
    .string()
    .check(
      z.minLength(password.minLength, 'Введите пароль'),
      z.maxLength(password.maxLength, `Максимальная длина пароля — ${password.maxLength}`),
    ),
});
