import type { RequestContext } from '@common/request-context';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { ClsService } from 'nestjs-cls';
import { PinoLogger } from 'nestjs-pino';
import { FileCleanupService } from '../cleanup/file-cleanup.service';
import { FILE_QUEUE_NAME, FileCleanupJobPayload, FileJobName } from './file-job.contracts';

@Processor(FILE_QUEUE_NAME, { concurrency: 1 })
export class FileProcessor extends WorkerHost {
  constructor(
    private readonly cls: ClsService<RequestContext>,
    private readonly cleanupService: FileCleanupService,
    private readonly logger: PinoLogger,
  ) {
    super();
    this.logger.setContext(FileProcessor.name);
  }

  async process(job: Job<FileCleanupJobPayload, void, FileJobName>): Promise<void> {
    if (job.name !== FileJobName.Cleanup) {
      // oxlint-disable-next-line typescript/restrict-template-expressions -- Redis can contain jobs from a different version.
      throw new Error(`Unknown file job: ${job.name}`);
    }
    await this.cls.runWith(
      { jobId: job.id, queue: FILE_QUEUE_NAME, attempt: job.attemptsMade + 1 },
      async () => {
        const result = await this.cleanupService.cleanup();
        this.logger.info(result, 'File cleanup completed');
      },
    );
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, error: Error): void {
    this.logger.error(
      { queue: FILE_QUEUE_NAME, jobId: job?.id, attempt: job?.attemptsMade, err: error },
      'File job failed',
    );
  }
}
