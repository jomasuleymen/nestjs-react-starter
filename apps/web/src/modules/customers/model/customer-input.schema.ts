import { z } from 'zod/mini';

import { statuses } from './customers.constants';

export const customerInput = z.object({
  name: z
    .string()
    .check(
      z.trim(),
      z.minLength(2, 'Введите хотя бы два символа'),
      z.maxLength(100, 'До 100 символов'),
    ),
  email: z
    .string()
    .check(
      z.trim(),
      z.maxLength(254, 'До 254 символов'),
      z.email('Укажите корректную почту'),
      z.toLowerCase(),
    ),
  company: z.string().check(z.trim(), z.maxLength(100, 'До 100 символов')),
  phone: z.string().check(
    z.trim(),
    z.maxLength(30, 'До 30 символов'),
    z.refine(
      (value) =>
        !value || (/^\+?[\d ()-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''))),
      'Укажите от 7 до 15 цифр, например +7 700 123 45 67',
    ),
  ),
  status: z.enum(statuses),
  notes: z.string().check(z.trim(), z.maxLength(500, 'До 500 символов')),
});
