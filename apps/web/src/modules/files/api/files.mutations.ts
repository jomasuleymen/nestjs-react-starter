import { mutationOptions } from '@tanstack/react-query';

import { downloadFile } from './download.service';
import { deleteFile } from './files.api';
import { confirmUpload, uploadFile } from './upload.service';

const fileKeys = {
  confirm: ['files', 'confirm'],
  upload: ['files', 'upload'],
  download: ['files', 'download'],
  delete: ['files', 'delete'],
} as const;

// A file action belongs to this visit. Never queue it for a later reconnect.
const fileMutationDefaults = { networkMode: 'always', gcTime: 0 } as const;

export const fileMutations = {
  confirm: mutationOptions({
    ...fileMutationDefaults,
    mutationFn: confirmUpload,
    mutationKey: fileKeys.confirm,
  }),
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
