export const FILE_FORMATS = {
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.ms-excel': ['.xls'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
} as const;

export const FILE_EXTENSIONS = Object.values(FILE_FORMATS).flat();
export const FILE_ACCEPT = FILE_EXTENSIONS.join(',');

export function isSupportedFileType(type: string): type is keyof typeof FILE_FORMATS {
  return Object.hasOwn(FILE_FORMATS, type);
}
