import { LoginDtoSchema } from '@starter/api-client';
import { z } from 'zod';

export const { login, password } = LoginDtoSchema.properties;

export const loginSchema = z.object({
  login: z
    .string()
    .trim()
    .min(login.minLength, `Минимальная длина логина — ${login.minLength}`)
    .max(login.maxLength, `Максимальная длина логина — ${login.maxLength}`),
  password: z
    .string()
    .min(password.minLength, 'Введите пароль')
    .max(password.maxLength, `Максимальная длина пароля — ${password.maxLength}`),
});
