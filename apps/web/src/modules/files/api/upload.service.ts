import {
  filesCompleteUpload,
  filesCreateUpload,
  type UploadUrlResponseDto,
} from '@starter/api-client';
import axios from 'axios';

import { ApiError, apiClient, normalizeApiError, parseResponse, type Access } from '@api/http';

import { validateFile } from '../model/files.policy';
import { uploadUrlSchema, completedFileSchema } from '../model/files.schemas';
import type { FileActionInput, FileRecord, UploadFileInput } from '../model/files.types';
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
      reject(new ApiError('Не удалось прочитать файл', { kind: 'unknown' }));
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

export async function uploadFile(
  { checksum = true, contentType: contentTypeOverride, file, onProgress, signal }: UploadFileInput,
  access?: Access,
): Promise<FileRecord> {
  throwIfAborted(signal);
  const contentType = validateFile(file, contentTypeOverride);

  let fileId: string | undefined;
  try {
    let checksumSha256: string | undefined;
    if (checksum) {
      onProgress?.({ percent: 0, phase: 'hashing' });
      checksumSha256 = await calculateSha256(file, signal);
    }

    if (access && !access.isCurrent()) throw abortError();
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
    const upload = parseResponse(uploadUrlSchema, uploadResponse.data);
    fileId = upload.fileId;
    if (access && !access.isCurrent()) throw abortError();
    await transfer(upload, { file, signal, onProgress });
    throwIfAborted(signal);
    if (access && !access.isCurrent()) throw abortError();
    onProgress?.({ percent: 100, phase: 'completing' });
  } catch (error) {
    if (fileId && (!access || (access.isCurrent() && access.can('files.delete')))) {
      await cleanupFailedUpload(fileId);
    }
    throw normalizeApiError(error);
  }

  // A lost confirmation response can mean a committed file. Never roll it back here.
  return confirmUpload({ fileId, signal });
}

const idleLimitMs = 60_000;

async function transfer(
  upload: UploadUrlResponseDto,
  { file, signal, onProgress }: UploadFileInput,
) {
  const idle = new AbortController();
  const armTimer = () => window.setTimeout(() => idle.abort(), idleLimitMs);
  let timer = armTimer();
  let finished = false;
  try {
    onProgress?.({ percent: 0, phase: 'uploading' });
    await axios.put(upload.uploadUrl, file, {
      headers: upload.requiredHeaders,
      signal: signal ? AbortSignal.any([signal, idle.signal]) : idle.signal,
      onUploadProgress: ({ loaded, total }) => {
        if (finished || idle.signal.aborted || signal?.aborted) return;
        window.clearTimeout(timer);
        timer = armTimer();
        const percent = Math.min(100, Math.round((loaded / (total || file.size)) * 100));
        onProgress?.({ percent, phase: 'uploading' });
      },
    });
  } catch (error) {
    if (idle.signal.aborted)
      throw new ApiError('Загрузка остановлена. Нет прогресса в течение минуты.', {
        kind: 'timeout',
      });
    throw error;
  } finally {
    finished = true;
    window.clearTimeout(timer);
  }
}

export class ConfirmationUnknown extends ApiError {
  constructor(
    readonly fileId: string,
    failure: ApiError,
  ) {
    super('Не удалось подтвердить загрузку. Можно повторить подтверждение без отправки файла.', {
      kind: failure.kind,
      status: failure.status,
      body: { requestId: failure.requestId, errorCode: failure.errorCode, validationErrors: [] },
    });
  }
}

export async function confirmUpload({ fileId, signal }: FileActionInput): Promise<FileRecord> {
  try {
    const { data } = await filesCompleteUpload({
      client: apiClient,
      path: { id: fileId },
      signal,
      throwOnError: true,
    });
    return parseResponse(completedFileSchema(fileId), data);
  } catch (error) {
    const failure = normalizeApiError(error);
    if (
      failure.kind === 'network' ||
      failure.kind === 'timeout' ||
      failure.kind === 'contract' ||
      (failure.status ?? 0) >= 500
    ) {
      throw new ConfirmationUnknown(fileId, failure);
    }
    throw failure;
  }
}
