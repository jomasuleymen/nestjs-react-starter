import { isSupportedFileType } from '@starter/file-policy';
import { ApiError } from '@api/http';

import {
  fileSizeLimitLabel,
  MAX_FILE_SIZE_BYTES,
  maxNameLength,
  maxContentTypeLength,
} from './files.constants';

const validationError = (message: string): ApiError =>
  new ApiError(message, { kind: 'validation' });

export const resolveFileContentType = (file: File, contentType?: string): string => {
  const explicitContentType = contentType?.trim();
  if (explicitContentType) {
    return explicitContentType.toLowerCase();
  }

  const browserContentType = file.type.trim();
  if (browserContentType) {
    return browserContentType.toLowerCase();
  }

  throw validationError('Не удалось определить MIME-тип файла. Передайте contentType явно.');
};

export const validateFile = (file: File, contentType?: string): string => {
  if (file.size === 0) {
    throw validationError('Нельзя загрузить пустой файл');
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw validationError(`Размер файла не должен превышать ${fileSizeLimitLabel}`);
  }

  if (file.name.length > maxNameLength) {
    throw validationError(`Имя файла должно содержать не более ${maxNameLength} символов`);
  }
  const type = resolveFileContentType(file, contentType);
  if (type.length > maxContentTypeLength) {
    throw validationError(`MIME-тип должен содержать не более ${maxContentTypeLength} символов`);
  }
  if (!isSupportedFileType(type)) {
    throw validationError('Этот формат файла не поддерживается');
  }
  return type;
};
