import ms from 'ms';
import { EnvEnvironment, PinoLogLevel } from './config.constants';
import { EnvironmentVariables } from './config.validation';

export class EnvConfigService {
  constructor(private readonly config: Readonly<EnvironmentVariables>) {}

  private required<K extends keyof EnvironmentVariables>(
    key: K,
  ): NonNullable<EnvironmentVariables[K]> {
    const value = this.config[key];
    if (value === undefined) {
      throw new Error(`Missing configuration for ${key}`);
    }
    return value;
  }

  /* GENERAL APPLICATION SETTINGS */
  getNodeEnv(): EnvEnvironment {
    return this.required('NODE_ENV');
  }

  getPort(): number {
    return this.required('PORT');
  }

  getCorsEnabled(): boolean {
    return this.required('CORS_ENABLED');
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
    return this.required('LOG_LEVEL');
  }

  /* JWT SETTINGS */
  getJwtAccessSecret(): string {
    return this.required('JWT_ACCESS_SECRET');
  }

  getJwtRefreshSecret(): string {
    return this.required('JWT_REFRESH_SECRET');
  }

  getJwtAccessTokenTtlSeconds(): number {
    const value = this.required('JWT_ACCESS_TOKEN_TTL');

    return Math.floor(ms(value as ms.StringValue) / ms('1s'));
  }

  getJwtRefreshTokenTtlSeconds(): number {
    const value = this.required('JWT_REFRESH_TOKEN_TTL');

    return Math.floor(ms(value as ms.StringValue) / ms('1s'));
  }

  /* SWAGGER SETTINGS */
  getSwaggerEnabled(): boolean {
    return this.required('SWAGGER_ENABLED');
  }

  /* DATABASE SETTINGS */
  getDatabaseUrl(): string {
    const user = encodeURIComponent(this.getDatabaseUser());
    const password = encodeURIComponent(this.getDatabasePassword());
    const host = this.getDatabaseHost();
    const port = this.getDatabasePort();
    const database = this.getDatabaseName();

    return `postgresql://${user}:${password}@${host}:${port}/${database}?schema=public`;
  }

  getDatabaseHost(): string {
    return this.required('DATABASE_HOST');
  }

  getDatabasePort(): number {
    return this.required('DATABASE_PORT');
  }

  getDatabaseUser(): string {
    return this.required('DATABASE_USER');
  }

  getDatabasePassword(): string {
    return this.required('DATABASE_PASSWORD');
  }

  getDatabaseName(): string {
    return this.required('DATABASE_NAME');
  }

  getDatabaseLogging(): boolean {
    return this.required('DATABASE_LOGGING');
  }

  /* QUEUE SETTINGS */
  getRedisHost(): string {
    return this.required('REDIS_HOST');
  }

  getRedisPort(): number {
    return this.required('REDIS_PORT');
  }

  getRedisPassword(): string | undefined {
    return this.config.REDIS_PASSWORD;
  }

  /* S3 SETTINGS */
  getS3Endpoint(): string {
    return this.required('S3_ENDPOINT');
  }

  getS3PublicEndpoint(): string {
    return this.required('S3_PUBLIC_ENDPOINT');
  }

  getS3Bucket(): string {
    return this.required('S3_BUCKET');
  }

  getS3Region(): string {
    return this.required('S3_REGION');
  }

  getS3AccessKey(): string {
    return this.required('S3_ACCESS_KEY');
  }

  getS3SecretKey(): string {
    return this.required('S3_SECRET_KEY');
  }

  getS3ForcePathStyle(): boolean {
    return this.required('S3_FORCE_PATH_STYLE');
  }
}
