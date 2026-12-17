import { mutationOptions } from '@tanstack/react-query';

import type { ValueOf } from '@shared/api/query';

import { deleteFile, downloadFile } from './files.api';
import { uploadFile } from './upload.service';

const fileKeys = {
  upload: ['files', 'upload'],
  download: ['files', 'download'],
  delete: ['files', 'delete'],
} as const;

declare module '@shared/api/query' {
  interface MutationKeys {
    files: ValueOf<typeof fileKeys>;
  }
}

// A file action belongs to this visit. Never queue it for a later reconnect.
const fileMutationDefaults = { networkMode: 'always', gcTime: 0 } as const;

export const fileMutations = {
  upload: mutationOptions({
    ...fileMutationDefaults,
    mutationFn: uploadFile,
    mutationKey: fileKeys.upload,
  }),
  download: mutationOptions({
    ...fileMutationDefaults,
    mutationFn: downloadFile,
    mutationKey: fileKeys.download,
  }),
  delete: mutationOptions({
    ...fileMutationDefaults,
    mutationFn: deleteFile,
    mutationKey: fileKeys.delete,
  }),
};
