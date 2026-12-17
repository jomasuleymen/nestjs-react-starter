import { CreateUploadDtoSchema } from '@starter/api-client';
import { filesize } from 'filesize';

const { sizeBytes, originalName, contentType } = CreateUploadDtoSchema.properties;
export const MAX_FILE_SIZE_BYTES = sizeBytes.maximum;
export const maxNameLength = originalName.maxLength;
export const maxContentTypeLength = contentType.maxLength;
export const fileSizeLimitLabel = filesize(MAX_FILE_SIZE_BYTES, {
  standard: 'iec',
  locale: 'ru-RU',
  roundingMethod: 'floor',
  symbols: { B: 'Б', KiB: 'КиБ', MiB: 'МиБ', GiB: 'ГиБ' },
});
