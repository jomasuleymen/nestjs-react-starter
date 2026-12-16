import { z } from 'zod/mini';

const clientEnvSchema = z.object({
  VITE_API_URL: z.optional(z.union([z.url(), z.literal('')])),
});

const clientEnv = clientEnvSchema.parse(import.meta.env);

export const env = {
  apiBaseUrl: clientEnv.VITE_API_URL ?? '',
} as const;
