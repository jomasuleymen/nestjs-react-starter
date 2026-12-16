import { Module } from '@nestjs/common';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';
import { ObjectStorageModule } from './object-storage/object-storage.module';

@Module({
  imports: [ObjectStorageModule],
  controllers: [FilesController],
  providers: [FilesService],
})
export class FilesModule {}
