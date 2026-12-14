import { EnvEnvironment, PinoLogLevel } from './config.constants';
import type { z } from 'zod';
import type { DatabaseEnvironment, EnvironmentVariables } from './config.validation';

export function getDatabaseUrl(config: z.infer<typeof DatabaseEnvironment>): string {
  const user = encodeURIComponent(config.DATABASE_USER);
  const password = encodeURIComponent(config.DATABASE_PASSWORD);
  const database = encodeURIComponent(config.DATABASE_NAME);
  return `postgresql://${user}:${password}@${config.DATABASE_HOST}:${config.DATABASE_PORT}/${database}?schema=public`;
}

export class EnvConfigService {
  constructor(private readonly config: Readonly<EnvironmentVariables>) {}

  /* GENERAL APPLICATION SETTINGS */
  getNodeEnv(): EnvEnvironment {
    return this.config.NODE_ENV;
  }

  getPort(): number {
    return this.config.PORT;
  }

  getCorsEnabled(): boolean {
    return this.config.CORS_ENABLED;
  }

  getCorsOrigins(): string[] | undefined {
    const value = this.config.CORS_ORIGINS;

    if (!value) {
      return undefined;
    }

    return value
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  }

  getLogLevel(): PinoLogLevel {
    return this.config.LOG_LEVEL;
  }

  /* JWT SETTINGS */
  getJwtAccessSecret(): string {
    return this.config.JWT_ACCESS_SECRET;
  }

  getJwtRefreshSecret(): string {
    return this.config.JWT_REFRESH_SECRET;
  }

  getJwtAccessTokenTtlSeconds(): number {
    return this.config.JWT_ACCESS_TOKEN_TTL;
  }

  getJwtRefreshTokenTtlSeconds(): number {
    return this.config.JWT_REFRESH_TOKEN_TTL;
  }

  /* SWAGGER SETTINGS */
  getSwaggerEnabled(): boolean {
    return this.config.SWAGGER_ENABLED;
  }

  /* DATABASE SETTINGS */
  getDatabaseUrl(): string {
    return getDatabaseUrl(this.config);
  }

  getDatabaseLogging(): boolean {
    return this.config.DATABASE_LOGGING;
  }

  getRedisConnection() {
    return {
      host: this.config.REDIS_HOST,
      port: this.config.REDIS_PORT,
      password: this.config.REDIS_PASSWORD,
    };
  }

  /* S3 SETTINGS */
  getS3Endpoint(): string {
    return this.config.S3_ENDPOINT;
  }

  getS3PublicEndpoint(): string {
    return this.config.S3_PUBLIC_ENDPOINT;
  }

  getS3Bucket(): string {
    return this.config.S3_BUCKET;
  }

  getS3Region(): string {
    return this.config.S3_REGION;
  }

  getS3AccessKey(): string {
    return this.config.S3_ACCESS_KEY;
  }

  getS3SecretKey(): string {
    return this.config.S3_SECRET_KEY;
  }

  getS3ForcePathStyle(): boolean {
    return this.config.S3_FORCE_PATH_STYLE;
  }
}
