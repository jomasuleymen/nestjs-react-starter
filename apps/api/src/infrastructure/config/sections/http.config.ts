import { z } from 'zod';
import { booleanSetting, byteSize, port } from '../config.validation';

export const httpConfig = z
  .object({
    PORT: port,
    HTTP_BODY_LIMIT: byteSize.prefault('5mb'),
    CORS_ENABLED: booleanSetting.default(true),
    CORS_ORIGINS: z.string().trim().optional(),
    SWAGGER_ENABLED: booleanSetting.default(false),
  })
  .transform((env) => ({
    port: env.PORT,
    bodyLimitBytes: env.HTTP_BODY_LIMIT,
    corsEnabled: env.CORS_ENABLED,
    corsOrigins: Object.freeze(
      env.CORS_ORIGINS?.split(',')
        .map((origin) => origin.trim())
        .filter(Boolean) ?? [],
    ),
    swaggerEnabled: env.SWAGGER_ENABLED,
  }))
  .readonly();
