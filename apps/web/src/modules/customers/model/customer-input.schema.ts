import { z } from 'zod';

import { customerLimits, initialStatuses } from './customers.constants';

export const customerInput = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Введите хотя бы два символа')
    .max(customerLimits.name, `До ${customerLimits.name} символов`),
  email: z
    .string()
    .trim()
    .max(customerLimits.email, `До ${customerLimits.email} символов`)
    .toLowerCase()
    .pipe(z.email('Укажите корректную почту')),
  company: z.string().trim().max(customerLimits.company, `До ${customerLimits.company} символов`),
  phone: z
    .string()
    .trim()
    .max(customerLimits.phone, `До ${customerLimits.phone} символов`)
    .refine(
      (value) =>
        !value || (/^\+?[\d ()-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''))),
      'Укажите от 7 до 15 цифр, например +7 700 123 45 67',
    ),
  status: z.enum(initialStatuses).optional(),
  notes: z.string().trim().max(customerLimits.notes, `До ${customerLimits.notes} символов`),
});
