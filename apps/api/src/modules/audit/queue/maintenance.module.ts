import { BullModule, InjectQueue, Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Injectable, Module, OnApplicationBootstrap } from '@nestjs/common';
import { Job, Queue } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';
import { RetentionService } from './retention.service';

const queueName = 'maintenance';
const jobName = 'maintenance.cleanup';
const queue = BullModule.registerQueue({ name: queueName });

@Injectable()
class MaintenanceScheduler implements OnApplicationBootstrap {
  constructor(@InjectQueue(queueName) private readonly jobs: Queue) {}
  async onApplicationBootstrap() {
    await this.jobs.upsertJobScheduler(
      'maintenance:cleanup:v1',
      { every: 15 * 60 * 1000 },
      { name: jobName },
    );
  }
}

@Processor(queueName, { concurrency: 1 })
class MaintenanceProcessor extends WorkerHost {
  constructor(
    private readonly retention: RetentionService,
    private readonly logger: PinoLogger,
  ) {
    super();
  }
  async process(job: Job) {
    if (job.name !== jobName) throw new Error('Unknown maintenance job');
    const result = await this.retention.cleanup();
    this.logger.info({ jobId: job.id, ...result }, 'Maintenance completed');
  }
  @OnWorkerEvent('failed')
  failed(job: Job | undefined, error: Error) {
    this.logger.error({ jobId: job?.id, err: error }, 'Maintenance failed');
  }
}

@Module({ imports: [queue], providers: [MaintenanceScheduler] })
export class MaintenanceSchedulerModule {}
@Module({ imports: [queue], providers: [MaintenanceProcessor, RetentionService] })
export class MaintenanceWorkerModule {}
