import { z } from 'zod';
import { booleanSetting, credential } from '../config.validation';

const endpoint = z
  .string()
  .trim()
  .pipe(z.url({ protocol: /^https?$/ }));

export const storageConfig = z
  .object({
    S3_ENDPOINT: endpoint,
    S3_PUBLIC_ENDPOINT: endpoint,
    S3_BUCKET: z.string().trim().min(1),
    S3_REGION: z.string().trim().min(1).default('us-east-1'),
    S3_ACCESS_KEY: credential,
    S3_SECRET_KEY: credential,
    S3_FORCE_PATH_STYLE: booleanSetting.default(true),
  })
  .transform((env) => ({
    endpoint: env.S3_ENDPOINT,
    publicEndpoint: env.S3_PUBLIC_ENDPOINT,
    bucket: env.S3_BUCKET,
    region: env.S3_REGION,
    accessKey: env.S3_ACCESS_KEY,
    secretKey: env.S3_SECRET_KEY,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
  }))
  .readonly();
