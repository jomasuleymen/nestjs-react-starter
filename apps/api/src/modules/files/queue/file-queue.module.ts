import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { FILE_QUEUE_NAME } from './file-job.contracts';

@Module({
  imports: [BullModule.registerQueue({ name: FILE_QUEUE_NAME })],
  exports: [BullModule],
})
export class FileQueueModule {}
