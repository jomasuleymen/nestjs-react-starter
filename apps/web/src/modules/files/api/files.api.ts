import { filesCreateDownloadUrl, filesDeleteFile } from '@starter/api-client';

import { ApiError, apiClient, normalizeApiError } from '@api/http';

import type { FileActionInput, FileDownload } from '../model/files.types';

const triggerBrowserDownload = (url: string): void => {
  const link = document.createElement('a');
  link.href = url;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.append(link);
  link.click();
  link.remove();
};

export const downloadFile = async ({ fileId, signal }: FileActionInput): Promise<FileDownload> => {
  try {
    const response = await filesCreateDownloadUrl({
      client: apiClient,
      path: { id: fileId },
      signal,
      throwOnError: true,
    });
    const download = response.data;
    if (signal?.aborted) throw new ApiError('Скачивание отменено', { kind: 'aborted' });
    triggerBrowserDownload(download.downloadUrl);
    return download;
  } catch (error: unknown) {
    throw normalizeApiError(error);
  }
};

export const deleteFile = async ({ fileId, signal }: FileActionInput): Promise<void> => {
  try {
    await filesDeleteFile({ client: apiClient, path: { id: fileId }, signal, throwOnError: true });
  } catch (error: unknown) {
    throw normalizeApiError(error);
  }
};
