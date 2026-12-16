import { RequestContextModule } from '@common/request-context';
import { Global, Module } from '@nestjs/common';
import { CacheModule } from './cache/cache.module';
import { EnvConfigService } from './config/config.service';
import { PrismaModule } from './database/prisma.module';
import { LoggerModule } from './logging/logger.module';
import { BullQueueModule } from './queue/bull-queue.module';

const sharedModules = [
  RequestContextModule,
  LoggerModule,
  PrismaModule,
  BullQueueModule,
  CacheModule,
];

@Global()
@Module({
  imports: sharedModules,
  providers: [{ provide: EnvConfigService, useFactory: () => new EnvConfigService(process.env) }],
  exports: [...sharedModules, EnvConfigService],
})
export class InfrastructureModule {}
