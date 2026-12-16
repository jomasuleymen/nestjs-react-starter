import { z } from 'zod';
import { booleanSetting, credential, port } from '../config.validation';

export const DatabaseEnvironment = z.object({
  DATABASE_HOST: z.string().trim().min(1),
  DATABASE_PORT: port,
  DATABASE_USER: z.string().trim().min(1),
  DATABASE_PASSWORD: credential,
  DATABASE_NAME: z.string().trim().min(1),
  DATABASE_LOGGING: booleanSetting.default(false),
});

export function getDatabaseUrl(config: z.infer<typeof DatabaseEnvironment>): string {
  const user = encodeURIComponent(config.DATABASE_USER);
  const password = encodeURIComponent(config.DATABASE_PASSWORD);
  const database = encodeURIComponent(config.DATABASE_NAME);
  return `postgresql://${user}:${password}@${config.DATABASE_HOST}:${config.DATABASE_PORT}/${database}?schema=public`;
}

export const databaseConfig = DatabaseEnvironment.transform((env) => ({
  url: getDatabaseUrl(env),
  logging: env.DATABASE_LOGGING,
})).readonly();
