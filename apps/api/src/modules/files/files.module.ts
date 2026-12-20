import { FileCleanupService } from './cleanup/file-cleanup.service';
import { AuditModule } from '@modules/audit/audit.module';
import { Module } from '@nestjs/common';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';
import { ObjectStorageModule } from './object-storage/object-storage.module';

@Module({
  imports: [AuditModule, ObjectStorageModule],
  controllers: [FilesController],
  providers: [FilesService, FileCleanupService],
})
export class FilesModule {}
