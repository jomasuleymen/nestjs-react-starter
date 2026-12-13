import {
  DatabaseEnvironment,
  EnvironmentSchema,
  QueueEnvironment,
} from '@infra/config/config.validation';
import { InfrastructureModule } from '@infra/infrastructure.module';
import { BullQueueModule } from '@infra/queue/bull-queue.module';
import { StorageEnvironment } from '@modules/files/object-storage/storage.environment';
import { FileSchedulerModule } from '@modules/files/queue/file-scheduler.module';
import { FileWorkerModule } from '@modules/files/queue/file-worker.module';
import { DynamicModule, Module, Type } from '@nestjs/common';
import { BackgroundJob, BackgroundRole, BackgroundRuntimeConfig } from './background.config';

interface BackgroundFeature {
  module: Type<unknown>;
  schemas: EnvironmentSchema[];
}

const BACKGROUND_MODULES: Record<
  BackgroundRole,
  Partial<Record<BackgroundJob, BackgroundFeature>>
> = {
  [BackgroundRole.Worker]: {
    [BackgroundJob.Files]: {
      module: FileWorkerModule,
      schemas: [DatabaseEnvironment, StorageEnvironment],
    },
  },
  [BackgroundRole.Scheduler]: {
    [BackgroundJob.Files]: { module: FileSchedulerModule, schemas: [] },
  },
};

@Module({})
export class BackgroundModule {
  static register(runtime: BackgroundRuntimeConfig): DynamicModule {
    const features = runtime.jobs.map((job) => {
      const feature = BACKGROUND_MODULES[runtime.role][job];
      if (!feature) {
        throw new Error(`Background job ${job} does not support role ${runtime.role}`);
      }

      return feature;
    });

    return {
      module: BackgroundModule,
      imports: [
        InfrastructureModule.register(
          QueueEnvironment,
          ...features.flatMap((feature) => feature.schemas),
        ),
        BullQueueModule,
        ...features.map((feature) => feature.module),
      ],
    };
  }
}
