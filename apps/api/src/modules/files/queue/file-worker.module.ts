import { AuditModule } from '@modules/audit/audit.module';
import { Module } from '@nestjs/common';
import { FileCleanupService } from '../cleanup/file-cleanup.service';
import { ObjectStorageModule } from '../object-storage/object-storage.module';
import { FileQueueModule } from './file-queue.module';
import { FileProcessor } from './file.processor';

@Module({
  imports: [AuditModule, ObjectStorageModule, FileQueueModule],
  providers: [FileCleanupService, FileProcessor],
})
export class FileWorkerModule {}
