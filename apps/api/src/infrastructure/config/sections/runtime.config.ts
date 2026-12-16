import { z } from 'zod';
import { EnvEnvironment, PINO_LOG_LEVEL } from '../config.constants';

export const nodeEnvironment = z
  .string()
  .trim()
  .pipe(z.enum(EnvEnvironment))
  .default(EnvEnvironment.Development);

export const runtimeConfig = z
  .object({
    NODE_ENV: nodeEnvironment,
    LOG_LEVEL: z.string().trim().pipe(z.enum(PINO_LOG_LEVEL)).default(PINO_LOG_LEVEL.Info),
  })
  .transform((env) => ({
    production: env.NODE_ENV === EnvEnvironment.Production,
    logLevel: env.LOG_LEVEL,
  }))
  .readonly();
