import { filesCompleteUpload, filesCreateUpload } from '@starter/api-client';
import axios from 'axios';

import { ApiError, apiClient, normalizeApiError } from '@api/http';

import { validateFile } from '../model/files.policy';
import type { FileRecord, UploadFileInput } from '../model/files.types';
import { deleteFile } from './files.api';

const abortError = (): ApiError => new ApiError('Загрузка файла отменена', { kind: 'aborted' });

const throwIfAborted = (signal?: AbortSignal): void => {
  if (signal?.aborted) {
    throw abortError();
  }
};

const readFile = (file: File, signal?: AbortSignal): Promise<ArrayBuffer> =>
  new Promise((resolve, reject) => {
    throwIfAborted(signal);

    const reader = new FileReader();
    const onAbort = (): void => reader.abort();
    const cleanup = (): void => signal?.removeEventListener('abort', onAbort);

    reader.addEventListener('load', () => {
      cleanup();
      if (!(reader.result instanceof ArrayBuffer)) {
        reject(new ApiError('Не удалось прочитать файл', { kind: 'unknown' }));
        return;
      }
      resolve(reader.result);
    });
    reader.addEventListener('error', () => {
      cleanup();
      reject(
        new ApiError('Не удалось прочитать файл', {
          cause: reader.error,
          kind: 'unknown',
        }),
      );
    });
    reader.addEventListener('abort', () => {
      cleanup();
      reject(abortError());
    });
    signal?.addEventListener('abort', onAbort, { once: true });
    reader.readAsArrayBuffer(file);
  });

const calculateSha256 = async (file: File, signal?: AbortSignal): Promise<string> => {
  const content = await readFile(file, signal);
  throwIfAborted(signal);
  const hash = await crypto.subtle.digest('SHA-256', content);
  throwIfAborted(signal);

  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
};

const cleanupFailedUpload = async (fileId: string): Promise<void> => {
  try {
    await deleteFile({ fileId });
  } catch {
    // Preserve the upload error. Server-side cleanup handles stale pending files.
  }
};

export async function uploadFile({
  checksum = true,
  contentType: contentTypeOverride,
  file,
  onProgress,
  signal,
}: UploadFileInput): Promise<FileRecord> {
  throwIfAborted(signal);
  const contentType = validateFile(file, contentTypeOverride);

  let fileId: string | undefined;
  let confirming = false;
  try {
    let checksumSha256: string | undefined;
    if (checksum) {
      onProgress?.({ percent: 0, phase: 'hashing' });
      checksumSha256 = await calculateSha256(file, signal);
    }

    onProgress?.({ percent: 0, phase: 'requesting' });
    const uploadResponse = await filesCreateUpload({
      body: {
        checksumSha256,
        contentType,
        originalName: file.name,
        sizeBytes: file.size,
      },
      client: apiClient,
      signal,
      throwOnError: true,
    });
    fileId = uploadResponse.data.fileId;
    onProgress?.({ percent: 0, phase: 'uploading' });
    await axios.put(uploadResponse.data.uploadUrl, file, {
      headers: uploadResponse.data.requiredHeaders,
      onUploadProgress: ({ loaded, total }) => {
        const uploadSize = total ?? file.size;
        const percent =
          uploadSize === 0 ? 0 : Math.min(100, Math.round((loaded / uploadSize) * 100));
        onProgress?.({ percent, phase: 'uploading' });
      },
      signal,
    });

    throwIfAborted(signal);
    onProgress?.({ percent: 100, phase: 'completing' });

    // Once completion is sent, a lost response can also mean a committed file.
    confirming = true;
    const completeResponse = await filesCompleteUpload({
      client: apiClient,
      path: { id: fileId },
      signal,
      throwOnError: true,
    });

    return completeResponse.data;
  } catch (error: unknown) {
    if (fileId && !confirming) await cleanupFailedUpload(fileId);
    const failure = normalizeApiError(error);
    if (confirming && (failure.kind === 'network' || (failure.status ?? 0) >= 500)) {
      throw new ApiError(
        'Сервер мог сохранить файл. Проверьте результат перед повторной загрузкой.',
        {
          kind: failure.kind,
          status: failure.status,
          cause: failure,
          body: {
            requestId: failure.requestId,
            errorCode: failure.errorCode,
            validationErrors: [],
          },
        },
      );
    }
    throw failure;
  }
}
