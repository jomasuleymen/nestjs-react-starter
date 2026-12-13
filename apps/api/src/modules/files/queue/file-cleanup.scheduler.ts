import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { Queue } from 'bullmq';
import { FILE_CLEANUP } from '../files.constants';
import { FILE_QUEUE_NAME, FileCleanupJobPayload, FileJobName } from './file-job.contracts';

const CLEANUP_SCHEDULER_ID = 'files:cleanup:v1';

@Injectable()
export class FileCleanupScheduler implements OnApplicationBootstrap {
  constructor(
    @InjectQueue(FILE_QUEUE_NAME)
    private readonly queue: Queue<
      FileCleanupJobPayload,
      void,
      FileJobName | typeof CLEANUP_SCHEDULER_ID
    >,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const every = FILE_CLEANUP.REPEAT_EVERY_MS;
    // BullMQ starts a new interval immediately unless we specify the next quarter hour.
    const startDate = (Math.floor(Date.now() / every) + 1) * every;

    await this.queue.upsertJobScheduler(
      CLEANUP_SCHEDULER_ID,
      { every, startDate },
      { name: FileJobName.Cleanup },
    );
  }
}
