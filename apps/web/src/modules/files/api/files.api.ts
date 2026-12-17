import { filesCreateDownloadUrl, filesDeleteFile } from '@starter/api-client';

import { apiClient, normalizeApiError, parseResponse } from '@api/http';

import { downloadUrlSchema } from '../model/files.schemas';
import type { FileActionInput, FileDownload } from '../model/files.types';

export const getDownloadUrl = async ({
  fileId,
  signal,
}: FileActionInput): Promise<FileDownload> => {
  try {
    const response = await filesCreateDownloadUrl({
      client: apiClient,
      path: { id: fileId },
      signal,
      throwOnError: true,
    });
    return parseResponse(downloadUrlSchema(fileId), response.data);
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
