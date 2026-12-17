import type { FileResponseDto, DownloadUrlResponseDto } from '@starter/api-client';

export type FileUploadPhase = 'completing' | 'hashing' | 'requesting' | 'uploading';

export interface FileUploadProgress {
  percent: number;
  phase: FileUploadPhase;
}

export type FileRecord = FileResponseDto;
export type FileDownload = DownloadUrlResponseDto;

export interface UploadFileInput {
  checksum?: boolean;
  contentType?: string;
  file: File;
  onProgress?: (progress: FileUploadProgress) => void;
  signal?: AbortSignal;
}

export interface FileActionInput {
  fileId: string;
  signal?: AbortSignal;
}
