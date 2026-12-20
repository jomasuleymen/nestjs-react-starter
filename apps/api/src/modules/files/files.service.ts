import { FileStatus, type File } from '@generated/prisma/client';
import { PrismaService } from '@infra/database/prisma.service';
import { AuditService } from '@modules/audit/audit.service';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { FileCleanupService } from './cleanup/file-cleanup.service';
import { ALLOWED_FILE_CONTENT_TYPES, FILE_LIMITS, FILE_UPLOAD_HEADERS } from './files.constants';
import { CreateUploadInput, FileRecord, PresignedDownload, PresignedUpload } from './files.types';
import { createAttachmentDisposition, createObjectKey, hexChecksumToBase64 } from './files.utils';
import { ObjectNotFoundError, ObjectStorageError } from './object-storage/object-storage.errors';
import { OBJECT_STORAGE, ObjectStorage } from './object-storage/object-storage.port';

const fileFields = {
  id: true,
  originalName: true,
  contentType: true,
  sizeBytes: true,
  checksumSha256: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class FilesService {
  constructor(
    private readonly audit: AuditService,
    private readonly cleanup: FileCleanupService,
    private readonly prisma: PrismaService,
    @Inject(OBJECT_STORAGE) private readonly objectStorage: ObjectStorage,
  ) {}

  async list(ownerUserId: string, page: number, size: number) {
    const where = { ownerUserId, status: FileStatus.READY };
    const [items, total] = await this.prisma.$transaction(
      [
        this.prisma.file.findMany({
          where,
          select: fileFields,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (page - 1) * size,
          take: size,
        }),
        this.prisma.file.count({ where }),
      ],
      { isolationLevel: 'RepeatableRead' },
    );
    return { items: items.map((file) => this.toFileRecord(file)), total };
  }

  async createUpload(input: CreateUploadInput): Promise<PresignedUpload> {
    this.validateUpload(input);
    const expiresAt = this.getExpiresAt(FILE_LIMITS.UPLOAD_URL_TTL_SECONDS);
    const bucket = this.objectStorage.defaultBucket;
    const key = createObjectKey(input.ownerUserId, input.originalName);
    try {
      const uploadUrl = await this.objectStorage.presignUpload({
        bucket,
        key,
        contentType: input.contentType,
        checksumSha256: input.checksumSha256,
        expiresInSeconds: FILE_LIMITS.UPLOAD_URL_TTL_SECONDS,
      });

      const fileId = await this.prisma.$transaction(async (tx) => {
        const file = await tx.file.create({
          data: {
            ownerUserId: input.ownerUserId,
            bucket,
            key,
            originalName: input.originalName.trim(),
            contentType: input.contentType,
            sizeBytes: input.sizeBytes,
            checksumSha256: input.checksumSha256,
            status: FileStatus.PENDING,
            uploadExpiresAt: expiresAt,
          },
          select: { id: true },
        });

        await this.audit.record(tx, {
          category: 'BUSINESS',
          action: 'files.upload_link_issued',
          actorId: input.ownerUserId,
          entityType: 'File',
          entityId: file.id,
        });
        return file.id;
      });
      return {
        fileId,
        uploadUrl,
        expiresAt,
        requiredHeaders: this.createUploadHeaders(input),
      };
    } catch (error) {
      this.throwObjectStorageException(error);
    }
  }

  async completeUpload(ownerUserId: string, fileId: string): Promise<FileRecord> {
    const file = await this.findOwnedFile(ownerUserId, fileId);

    if (file.status === FileStatus.READY) {
      return this.toFileRecord(file);
    }
    if (file.status !== FileStatus.PENDING || file.uploadExpiresAt! <= new Date()) {
      throw new NotFoundException('Файл не найден');
    }

    try {
      const metadata = await this.objectStorage.getMetadata(file.bucket, file.key);
      this.validateStoredObject(file, metadata);
    } catch (error) {
      this.throwObjectStorageException(error);
    }

    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const [updated] = await tx.file.updateManyAndReturn({
        where: {
          id: file.id,
          ownerUserId,
          status: FileStatus.PENDING,
          uploadExpiresAt: { gt: now },
        },
        data: { status: FileStatus.READY, readyAt: now },
        select: fileFields,
      });

      if (updated) {
        await this.audit.record(tx, {
          category: 'BUSINESS',
          action: 'files.upload_completed',
          actorId: ownerUserId,
          entityType: 'File',
          entityId: file.id,
        });
        return this.toFileRecord(updated);
      }

      const latest = await tx.file.findFirst({
        where: { id: fileId, ownerUserId, status: FileStatus.READY },
        select: fileFields,
      });
      if (!latest) throw new NotFoundException('Файл не найден');
      return this.toFileRecord(latest);
    });
  }

  async createDownload(ownerUserId: string, fileId: string): Promise<PresignedDownload> {
    const file = await this.findOwnedFile(ownerUserId, fileId);
    if (file.status !== FileStatus.READY) {
      throw new NotFoundException('Файл не найден');
    }

    try {
      const downloadUrl = await this.objectStorage.presignDownload({
        bucket: file.bucket,
        key: file.key,
        contentDisposition: createAttachmentDisposition(file.originalName),
        expiresInSeconds: FILE_LIMITS.DOWNLOAD_URL_TTL_SECONDS,
      });

      await this.prisma.$transaction(async (tx) => {
        const ready = await tx.file.findFirst({
          where: { id: file.id, ownerUserId, status: FileStatus.READY },
          select: { id: true },
        });
        if (!ready) throw new NotFoundException('Файл не найден');
        await this.audit.record(tx, {
          category: 'BUSINESS',
          action: 'files.download_link_issued',
          actorId: ownerUserId,
          entityType: 'File',
          entityId: file.id,
        });
      });
      return {
        fileId: file.id,
        downloadUrl,
        expiresAt: this.getExpiresAt(FILE_LIMITS.DOWNLOAD_URL_TTL_SECONDS),
      };
    } catch (error) {
      this.throwObjectStorageException(error);
    }
  }

  async delete(ownerUserId: string, fileId: string): Promise<void> {
    const file = await this.prisma.$transaction(async (tx) => {
      const current = await tx.file.findFirst({
        where: { id: fileId, ownerUserId },
        select: { id: true, status: true, bucket: true, key: true },
      });
      if (!current) throw new NotFoundException('Файл не найден');
      if (current.status === FileStatus.DELETED || current.status === FileStatus.DELETING) {
        return null;
      }

      const claimed = await tx.file.updateMany({
        where: {
          id: current.id,
          ownerUserId,
          status: current.status,
        },
        data: { status: FileStatus.DELETING, deletedAt: new Date() },
      });
      if (claimed.count !== 1) {
        throw new ConflictException('Состояние файла изменилось, повторите запрос');
      }

      await this.audit.record(tx, {
        category: 'BUSINESS',
        action: 'files.delete_requested',
        actorId: ownerUserId,
        entityType: 'File',
        entityId: current.id,
      });
      return current;
    });
    if (!file) return;

    try {
      await this.objectStorage.delete(file.bucket, file.key);
    } catch (error) {
      // The adapter logs storage failures. Cleanup retries records left in DELETING.
      if (error instanceof ObjectStorageError) return;
      if (!(error instanceof ObjectNotFoundError)) throw error;
    }
    await this.cleanup.markDeleted(file.id);
  }

  private async findOwnedFile(ownerUserId: string, fileId: string): Promise<File> {
    const file = await this.prisma.file.findFirst({
      where: { id: fileId, ownerUserId },
    });
    if (!file) {
      throw new NotFoundException('Файл не найден');
    }

    return file;
  }

  private validateUpload(input: CreateUploadInput): void {
    if (!ALLOWED_FILE_CONTENT_TYPES.includes(input.contentType)) {
      throw new BadRequestException('Тип файла не разрешен');
    }
    if (input.sizeBytes > FILE_LIMITS.MAX_UPLOAD_SIZE_BYTES) {
      throw new BadRequestException('Размер файла превышает допустимый лимит');
    }
  }

  private validateStoredObject(
    file: File,
    metadata: {
      contentLength: number;
      contentType?: string;
      checksumSha256?: string;
    },
  ): void {
    if (metadata.contentLength !== file.sizeBytes || metadata.contentType !== file.contentType) {
      throw new BadRequestException('Загруженный объект не соответствует заявленным параметрам');
    }
    if (file.checksumSha256 && metadata.checksumSha256 !== file.checksumSha256) {
      throw new BadRequestException('Контрольная сумма загруженного объекта не совпадает');
    }
  }

  private createUploadHeaders(input: CreateUploadInput): Record<string, string> {
    const headers: Record<string, string> = {
      [FILE_UPLOAD_HEADERS.CONTENT_TYPE]: input.contentType,
    };
    if (input.checksumSha256) {
      headers[FILE_UPLOAD_HEADERS.CHECKSUM_SHA256] = hexChecksumToBase64(input.checksumSha256);
    }

    return headers;
  }

  private toFileRecord(file: Pick<File, keyof typeof fileFields>): FileRecord {
    return {
      id: file.id,
      originalName: file.originalName,
      contentType: file.contentType,
      sizeBytes: file.sizeBytes,
      checksumSha256: file.checksumSha256 ?? undefined,
      status: file.status,
      createdAt: file.createdAt,
      updatedAt: file.updatedAt,
    };
  }

  private getExpiresAt(ttlSeconds: number): Date {
    return new Date(Date.now() + ttlSeconds * 1_000);
  }

  private throwObjectStorageException(error: unknown): never {
    if (error instanceof ObjectNotFoundError) {
      throw new NotFoundException('Файл не найден');
    }
    if (error instanceof ObjectStorageError) {
      throw new ServiceUnavailableException('Файловое хранилище временно недоступно');
    }
    throw error;
  }
}
