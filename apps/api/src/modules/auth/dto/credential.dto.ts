import { z } from 'zod';
import { passwordSchema } from '../password.service';

export const credentialSchema = z
  .strictObject({
    token: z.string().regex(/^[\w-]{43}$/),
    password: passwordSchema,
  })
  .meta({ id: 'CredentialDto' });
export type CredentialDto = z.infer<typeof credentialSchema>;
