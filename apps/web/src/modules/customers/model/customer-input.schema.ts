import { CreateCustomerDtoSchema, UpdateCustomerDtoSchema } from '@starter/api-client';
import { z } from 'zod';

import { initialStatuses } from './customers.constants';

const text = ({ maxLength }: { maxLength: number }) =>
  z.string().trim().max(maxLength, `До ${maxLength} символов`);

function customerInput(
  fields: typeof UpdateCustomerDtoSchema.properties | typeof CreateCustomerDtoSchema.properties,
) {
  return z.object({
    name: text(fields.name).min(
      fields.name.minLength,
      `Минимум символов — ${fields.name.minLength}`,
    ),
    email: text(fields.email).toLowerCase().pipe(z.email('Укажите корректную почту')),
    company: text(fields.company),
    phone: text(fields.phone).refine(
      (value) =>
        !value || (/^\+?[\d ()-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''))),
      'Укажите от 7 до 15 цифр, например +7 700 123 45 67',
    ),
    status: z.enum(initialStatuses).optional(),
    notes: text(fields.notes),
  });
}

export const createCustomerInput = customerInput(CreateCustomerDtoSchema.properties);
export const updateCustomerInput = customerInput(UpdateCustomerDtoSchema.properties);
