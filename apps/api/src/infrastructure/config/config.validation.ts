import 'reflect-metadata';
import { ToBoolean } from '@common/decorators/transform/to-boolean.decorator';
import { TrimString } from '@common/decorators/transform/trim-string.decorator';
import type { AuthEnvironment } from '@modules/auth/auth.environment';
import type { StorageEnvironment } from '@modules/files/object-storage/storage.environment';
import { ClassConstructor, plainToInstance, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  validateSync,
} from 'class-validator';
import { EnvEnvironment, PINO_LOG_LEVEL, PinoLogLevel } from './config.constants';

export class AppEnvironment {
  @TrimString()
  @IsEnum(EnvEnvironment)
  @IsOptional()
  NODE_ENV: EnvEnvironment = EnvEnvironment.Development;
}

export class LoggingEnvironment {
  @TrimString()
  @IsIn(Object.values(PINO_LOG_LEVEL))
  @IsOptional()
  LOG_LEVEL: PinoLogLevel = PINO_LOG_LEVEL.Info;
}

export class HttpEnvironment {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65_535)
  PORT: number;

  @ToBoolean()
  @IsBoolean()
  @IsOptional()
  CORS_ENABLED: boolean = true;

  @TrimString()
  @IsString()
  @IsOptional()
  CORS_ORIGINS?: string;

  @ToBoolean()
  @IsBoolean()
  @IsOptional()
  SWAGGER_ENABLED: boolean = false;
}

export class DatabaseEnvironment {
  @TrimString()
  @IsString()
  @IsNotEmpty()
  DATABASE_HOST: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65_535)
  DATABASE_PORT: number;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  DATABASE_USER: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  DATABASE_PASSWORD: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  DATABASE_NAME: string;

  @ToBoolean()
  @IsBoolean()
  @IsOptional()
  DATABASE_LOGGING: boolean = false;
}

export class QueueEnvironment {
  @TrimString()
  @IsString()
  @IsNotEmpty()
  REDIS_HOST: string = 'localhost';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65_535)
  REDIS_PORT: number = 6379;

  @IsString()
  @IsOptional()
  @Matches(/\S/)
  REDIS_PASSWORD?: string;
}

export type EnvironmentVariables = Partial<
  AppEnvironment &
    LoggingEnvironment &
    HttpEnvironment &
    AuthEnvironment &
    DatabaseEnvironment &
    QueueEnvironment &
    StorageEnvironment
>;

export type EnvironmentSchema = ClassConstructor<EnvironmentVariables>;

export function validate(
  config: NodeJS.ProcessEnv,
  schemas: readonly EnvironmentSchema[],
): Readonly<EnvironmentVariables> {
  const errors: string[] = [];
  const values: EnvironmentVariables = {};

  const activeSchemas: EnvironmentSchema[] = [AppEnvironment, LoggingEnvironment, ...schemas];
  for (const schema of activeSchemas) {
    const section = plainToInstance(schema, config);
    const failures = validateSync(section, {
      whitelist: true,
      forbidUnknownValues: true,
      validationError: { target: false, value: false },
    });
    for (const failure of failures) {
      const messages = Object.values(failure.constraints ?? {}).join(', ');
      errors.push(`${failure.property}: ${messages}`);
    }
    Object.assign(values, section);
  }

  if (errors.length > 0) {
    throw new Error(`Environment validation failed: ${errors.join(', ')}`);
  }
  return Object.freeze(values);
}
