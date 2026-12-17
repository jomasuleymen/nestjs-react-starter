import {
  FileStatus,
  type DownloadUrlResponseDto,
  type FileResponseDto,
  type UploadUrlResponseDto,
} from '@starter/api-client';
import { z } from 'zod';

const signedUrl = z.url({ protocol: /^https?$/ });
const timestamp = z.iso.datetime({ offset: true });

export const uploadUrlSchema = z.object({
  fileId: z.string().trim().min(1),
  uploadUrl: signedUrl,
  requiredHeaders: z.record(z.string(), z.string()),
  expiresAt: timestamp,
}) satisfies z.ZodType<UploadUrlResponseDto>;

export function completedFileSchema(fileId: string) {
  return z.object({
    id: z.literal(fileId),
    status: z.literal(FileStatus.READY),
    originalName: z.string(),
    contentType: z.string().min(1),
    sizeBytes: z.int().positive(),
    checksumSha256: z.string().optional(),
    createdAt: timestamp,
    updatedAt: timestamp,
  }) satisfies z.ZodType<FileResponseDto>;
}

export function downloadUrlSchema(fileId: string) {
  return z.object({
    fileId: z.literal(fileId),
    downloadUrl: signedUrl,
    expiresAt: timestamp,
  }) satisfies z.ZodType<DownloadUrlResponseDto>;
}
