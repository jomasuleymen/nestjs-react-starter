import { z } from 'zod';

import { statuses } from './customers.constants';

export const customerInput = z.object({
  name: z.string().trim().min(2, 'Введите хотя бы два символа').max(100, 'До 100 символов'),
  email: z
    .string()
    .trim()
    .max(254, 'До 254 символов')
    .toLowerCase()
    .pipe(z.email('Укажите корректную почту')),
  company: z.string().trim().max(100, 'До 100 символов'),
  phone: z
    .string()
    .trim()
    .max(30, 'До 30 символов')
    .refine(
      (value) =>
        !value || (/^\+?[\d ()-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''))),
      'Укажите от 7 до 15 цифр, например +7 700 123 45 67',
    ),
  status: z.enum(statuses),
  notes: z.string().trim().max(500, 'До 500 символов'),
});
