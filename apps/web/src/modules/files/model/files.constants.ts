import { CreateUploadDtoSchema } from '@starter/api-client';
import { filesize } from 'filesize';

export const MAX_FILE_SIZE_BYTES = CreateUploadDtoSchema.properties.sizeBytes.maximum;
export const fileSizeLimitLabel = filesize(MAX_FILE_SIZE_BYTES, {
  standard: 'iec',
  locale: 'ru-RU',
  roundingMethod: 'floor',
  symbols: { B: 'Б', KiB: 'КиБ', MiB: 'МиБ', GiB: 'ГиБ' },
});
