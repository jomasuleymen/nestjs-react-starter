import { z } from 'zod';

const clientEnvSchema = z.object({
  VITE_DEVTOOLS: z.enum(['true', 'false']).optional(),
  VITE_API_URL: z.union([z.url(), z.literal('')]).optional(),
});

const clientEnv = clientEnvSchema.parse(import.meta.env);

export const env = {
  devtools: clientEnv.VITE_DEVTOOLS === 'true',
  apiBaseUrl: clientEnv.VITE_API_URL ?? '',
} as const;
