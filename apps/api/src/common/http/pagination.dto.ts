import { z } from 'zod';

const positiveInteger = z.string().regex(/^[1-9]\d*$/);
export const paginationSchema = z.strictObject({
  page: positiveInteger.default('1').pipe(z.coerce.number<string>().int().max(1000000)),
  size: z
    .string()
    .regex(/^(10|20|50)$/)
    .default('20')
    .transform(Number),
});
