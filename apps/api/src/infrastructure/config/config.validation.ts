import ms from 'ms';
import { z } from 'zod';
import { EnvEnvironment, PINO_LOG_LEVEL } from './config.constants';

const port = z.coerce.number().int().min(1).max(65_535);
const booleanSetting = z
  .string()
  .trim()
  .pipe(z.stringbool({ truthy: ['1', 'true'], falsy: ['0', 'false'] }));

const secret = z.string().min(32).regex(/\S/);
const duration = z
  .string()
  .trim()
  .transform((value) => (value ? Math.floor(ms(value as ms.StringValue) / 1000) : 0))
  .pipe(z.number().int().positive());

const endpoint = z
  .string()
  .trim()
  .pipe(z.url({ protocol: /^https?$/ }));
const credential = z.string().regex(/\S/);

export const DatabaseEnvironment = z.object({
  DATABASE_HOST: z.string().trim().min(1),
  DATABASE_PORT: port,
  DATABASE_USER: z.string().trim().min(1),
  DATABASE_PASSWORD: credential,
  DATABASE_NAME: z.string().trim().min(1),
  DATABASE_LOGGING: booleanSetting.default(false),
});

const environmentSchema = DatabaseEnvironment.extend({
  NODE_ENV: z.string().trim().pipe(z.enum(EnvEnvironment)).default(EnvEnvironment.Development),
  LOG_LEVEL: z.string().trim().pipe(z.enum(PINO_LOG_LEVEL)).default(PINO_LOG_LEVEL.Info),

  PORT: port,
  CORS_ENABLED: booleanSetting.default(true),
  CORS_ORIGINS: z.string().trim().optional(),
  SWAGGER_ENABLED: booleanSetting.default(false),

  JWT_ACCESS_SECRET: secret,
  JWT_REFRESH_SECRET: secret,
  JWT_ACCESS_TOKEN_TTL: duration,
  JWT_REFRESH_TOKEN_TTL: duration,

  REDIS_HOST: z.string().trim().min(1).default('localhost'),
  REDIS_PORT: port.default(6379),
  REDIS_PASSWORD: credential.optional(),

  S3_ENDPOINT: endpoint,
  S3_PUBLIC_ENDPOINT: endpoint,
  S3_BUCKET: z.string().trim().min(1),
  S3_REGION: z.string().trim().min(1).default('us-east-1'),
  S3_ACCESS_KEY: credential,
  S3_SECRET_KEY: credential,
  S3_FORCE_PATH_STYLE: booleanSetting.default(true),
});

export type EnvironmentVariables = z.infer<typeof environmentSchema>;

export function validate(config: NodeJS.ProcessEnv): Readonly<EnvironmentVariables> {
  const result = environmentSchema.safeParse(config);
  if (!result.success) {
    // Never include environment values in startup errors.
    const errors = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.code}`);
    throw new Error(`Environment validation failed: ${errors.join(', ')}`);
  }
  return Object.freeze(result.data);
}
