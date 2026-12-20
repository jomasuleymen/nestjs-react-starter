import {
  FileStatus,
  type DownloadUrlResponseDto,
  type FilePageDto,
  type FileResponseDto,
  type UploadUrlResponseDto,
} from '@starter/api-client';
import { z } from 'zod';
import { pageSizes } from './files.constants';

const signedUrl = z.url({ protocol: /^https?$/ });
const timestamp = z.iso.datetime({ offset: true });

export const uploadUrlSchema = z.object({
  fileId: z.string().trim().min(1),
  uploadUrl: signedUrl,
  requiredHeaders: z.record(z.string(), z.string()),
  expiresAt: timestamp,
}) satisfies z.ZodType<UploadUrlResponseDto>;

export const fileSearch = z.object({
  page: z.int().positive().max(1_000_000).catch(1),
  size: z.literal(pageSizes).catch(20),
});
export type FileSearch = z.infer<typeof fileSearch>;

const readyFile = z.object({
  id: z.uuid(),
  status: z.literal(FileStatus.READY),
  originalName: z.string(),
  contentType: z.string().min(1),
  sizeBytes: z.int().positive(),
  checksumSha256: z.string().optional(),
  createdAt: timestamp,
  updatedAt: timestamp,
}) satisfies z.ZodType<FileResponseDto>;

export const filePageSchema = z.object({
  items: z.array(readyFile),
  total: z.int().nonnegative(),
}) satisfies z.ZodType<FilePageDto>;

export function completedFileSchema(fileId: string) {
  return readyFile.extend({ id: z.literal(fileId) });
}

export function downloadUrlSchema(fileId: string) {
  return z.object({
    fileId: z.literal(fileId),
    downloadUrl: signedUrl,
    expiresAt: timestamp,
  }) satisfies z.ZodType<DownloadUrlResponseDto>;
}
