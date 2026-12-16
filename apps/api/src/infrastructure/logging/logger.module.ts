import { RequestContextService } from '@common/request-context';
import { Module } from '@nestjs/common';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';
import { EnvConfigService } from '../config/config.service';
import { pinoConfig } from './pino.logger';

@Module({
  imports: [
    PinoLoggerModule.forRootAsync({
      useFactory: pinoConfig,
      inject: [EnvConfigService, RequestContextService],
    }),
  ],

  exports: [PinoLoggerModule],
})
export class LoggerModule {}
