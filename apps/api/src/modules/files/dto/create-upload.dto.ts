import { ApiProperty } from '@nestjs/swagger';
import { pick } from 'es-toolkit/object';
import { z } from 'zod';
import { FILE_LIMITS } from '../files.constants';
import type { PresignedUpload } from '../files.types';

export const createUploadSchema = z
  .strictObject({
    checksumSha256: z
      .string()
      .trim()
      .toLowerCase()
      .refine((value) => /^[a-f0-9]{64}$/.test(value), 'Должно быть SHA-256 хэшем')
      .optional()
      .describe('Hex-encoded SHA-256 checksum'),
    originalName: z
      .string({ error: 'Должно быть строкой' })
      .max(255, 'Максимальная длина: 255 символов'),
    contentType: z
      .string()
      .max(255, 'Максимальная длина: 255 символов')
      .refine((value) => /^[\w.+-]+\/[\w.+-]+$/.test(value), 'Должно быть MIME-типом'),
    sizeBytes: z.preprocess(
      (value) => (typeof value === 'string' ? Number(value) : value),
      z
        .number({ error: 'Должно быть числом' })
        .min(1, 'Укажите положительный размер файла')
        .max(FILE_LIMITS.MAX_UPLOAD_SIZE_BYTES, 'Превышен лимит размера файла')
        .refine(Number.isSafeInteger, 'Должно быть целым числом'),
    ),
  })
  .meta({ id: 'CreateUploadDto' });

export type CreateUploadDto = z.infer<typeof createUploadSchema>;

export class UploadUrlResponseDto {
  fileId: string;
  uploadUrl: string;
  expiresAt: Date;

  @ApiProperty({ type: 'object', additionalProperties: { type: 'string' } })
  requiredHeaders: Record<string, string>;

  static from(upload: PresignedUpload): UploadUrlResponseDto {
    return pick(upload, ['fileId', 'uploadUrl', 'expiresAt', 'requiredHeaders']);
  }
}
