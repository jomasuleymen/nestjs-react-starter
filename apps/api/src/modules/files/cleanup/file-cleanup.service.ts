import { AuditService } from '@modules/audit/audit.service';
import { FileStatus, type File } from '@generated/prisma/client';
import { PrismaService } from '@infra/database/prisma.service';
import { Inject, Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { FILE_CLEANUP } from '../files.constants';
import { FileCleanupResult } from '../files.types';
import { ObjectNotFoundError } from '../object-storage/object-storage.errors';
import { OBJECT_STORAGE, ObjectStorage } from '../object-storage/object-storage.port';

@Injectable()
export class FileCleanupService {
  constructor(
    private readonly audit: AuditService,
    private readonly prisma: PrismaService,
    @Inject(OBJECT_STORAGE) private readonly objectStorage: ObjectStorage,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(FileCleanupService.name);
  }

  async cleanup(now = new Date()): Promise<FileCleanupResult> {
    const files = await this.prisma.file.findMany({
      where: {
        OR: [
          { status: FileStatus.PENDING, uploadExpiresAt: { lte: now } },
          { status: FileStatus.DELETING },
        ],
      },
      select: { id: true, status: true },
      orderBy: [{ updatedAt: 'asc' }, { id: 'asc' }],
      take: FILE_CLEANUP.BATCH_SIZE,
    });
    const result: FileCleanupResult = {
      expiredUploads: 0,
      deletedObjects: 0,
      failedObjects: 0,
    };

    for (const { id, status } of files) {
      const expired = status === FileStatus.PENDING;
      const file = expired
        ? await this.claimExpiredUpload(id, now)
        : await this.prisma.file.findFirst({
            where: { id, status: FileStatus.DELETING },
            select: { id: true, bucket: true, key: true },
          });
      if (!file) continue;
      if (expired) result.expiredUploads += 1;
      await this.deleteObject(file, result);
    }

    return result;
  }

  private async claimExpiredUpload(fileId: string, now: Date) {
    return this.prisma.$transaction(async (tx) => {
      const [file] = await tx.file.updateManyAndReturn({
        where: {
          id: fileId,
          status: FileStatus.PENDING,
          uploadExpiresAt: { lte: now },
        },
        data: { status: FileStatus.DELETING, deletedAt: now },
        select: { id: true, bucket: true, key: true },
      });

      if (!file) return null;
      await this.audit.record(tx, {
        category: 'BUSINESS',
        action: 'files.upload_expired',
        entityType: 'File',
        entityId: fileId,
      });
      return file;
    });
  }

  private async deleteObject(file: Pick<File, 'id' | 'bucket' | 'key'>, result: FileCleanupResult) {
    try {
      await this.objectStorage.delete(file.bucket, file.key);
    } catch (error) {
      if (!(error instanceof ObjectNotFoundError)) {
        // Move failed objects behind older work so a full batch cannot starve the queue.
        await this.prisma.file.updateMany({
          where: { id: file.id, status: FileStatus.DELETING },
          data: { updatedAt: new Date() },
        });
        result.failedObjects += 1;
        this.logger.warn({ err: error, fileId: file.id }, 'File object cleanup failed');
        return;
      }
    }

    result.deletedObjects += await this.markDeleted(file.id);
  }

  async markDeleted(fileId: string): Promise<number> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.file.updateMany({
        where: { id: fileId, status: FileStatus.DELETING },
        data: { status: FileStatus.DELETED, deletedAt: new Date() },
      });
      if (count) {
        await this.audit.record(tx, {
          category: 'BUSINESS',
          action: 'files.storage_deleted',
          entityType: 'File',
          entityId: fileId,
        });
      }
      return count;
    });
  }
}
