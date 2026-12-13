import { DynamicModule, Global, Module } from '@nestjs/common';
import { EnvConfigService } from './config/config.service';
import { EnvironmentSchema, validate } from './config/config.validation';
import { LoggerModule } from './logging/logger.module';

@Global()
@Module({ imports: [LoggerModule], exports: [LoggerModule] })
export class InfrastructureModule {
  static register(...schemas: EnvironmentSchema[]): DynamicModule {
    return {
      module: InfrastructureModule,
      providers: [
        {
          provide: EnvConfigService,
          useFactory: () => new EnvConfigService(validate(process.env, schemas)),
        },
      ],
      exports: [EnvConfigService],
    };
  }
}
