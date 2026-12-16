import { Module } from '@nestjs/common';
import { OBJECT_STORAGE } from './object-storage.port';
import { S3ObjectStorageAdapter } from './s3-object-storage.adapter';

@Module({
  providers: [{ provide: OBJECT_STORAGE, useClass: S3ObjectStorageAdapter }],
  exports: [OBJECT_STORAGE],
})
export class ObjectStorageModule {}
