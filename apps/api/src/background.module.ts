import {
  MaintenanceSchedulerModule,
  MaintenanceWorkerModule,
} from '@modules/audit/queue/maintenance.module';
import {
  BackgroundJob,
  BackgroundRole,
  BackgroundRuntimeConfig,
} from '@app/background/background.config';
import { InfrastructureModule } from '@infra/infrastructure.module';
import { FileSchedulerModule } from '@modules/files/queue/file-scheduler.module';
import { FileWorkerModule } from '@modules/files/queue/file-worker.module';
import { DynamicModule, Module, Type } from '@nestjs/common';

const BACKGROUND_MODULES: Record<BackgroundRole, Partial<Record<BackgroundJob, Type<unknown>>>> = {
  [BackgroundRole.Worker]: {
    [BackgroundJob.Files]: FileWorkerModule,
    [BackgroundJob.Maintenance]: MaintenanceWorkerModule,
  },
  [BackgroundRole.Scheduler]: {
    [BackgroundJob.Files]: FileSchedulerModule,
    [BackgroundJob.Maintenance]: MaintenanceSchedulerModule,
  },
};

@Module({ imports: [InfrastructureModule] })
export class BackgroundModule {
  static register(runtime: BackgroundRuntimeConfig): DynamicModule {
    const imports = runtime.jobs.map((job) => {
      const feature = BACKGROUND_MODULES[runtime.role][job];
      if (!feature) {
        throw new Error(`Background job ${job} does not support role ${runtime.role}`);
      }
      return feature;
    });

    return { module: BackgroundModule, imports };
  }
}
