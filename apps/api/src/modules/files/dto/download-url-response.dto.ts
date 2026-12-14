import { pick } from 'es-toolkit/object';
import type { PresignedDownload } from '../files.types';

export class DownloadUrlResponseDto {
  fileId: string;
  downloadUrl: string;
  expiresAt: Date;

  static from(download: PresignedDownload): DownloadUrlResponseDto {
    return pick(download, ['fileId', 'downloadUrl', 'expiresAt']);
  }
}
