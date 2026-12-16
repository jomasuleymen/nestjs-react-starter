import { z } from 'zod';
import { credential, port } from '../config.validation';

export const redisConfig = z
  .object({
    REDIS_HOST: z.string().trim().min(1).default('localhost'),
    REDIS_PORT: port.default(6379),
    REDIS_PASSWORD: credential.optional(),
  })
  .transform((env) => ({
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    password: env.REDIS_PASSWORD,
  }))
  .readonly();
