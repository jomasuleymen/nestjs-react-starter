export const FILE_QUEUE_NAME = 'files';

export enum FileJobName {
  Cleanup = 'files.cleanup',
}

export type FileCleanupJobPayload = Record<string, never>;
