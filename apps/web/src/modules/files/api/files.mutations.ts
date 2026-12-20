import { mutationOptions } from '@tanstack/react-query';
import { ApiError, type Access } from '@api/http';

import type { FileActionInput, UploadFileInput } from '../model/files.types';
import { downloadFile } from './download.service';
import { deleteFile } from './files.api';
import { fileKeys } from './files.queries';
import { confirmUpload, uploadFile } from './upload.service';

type FileMutation = 'confirm' | 'upload' | 'download' | 'delete';
const fileMutationKey = (scope: string, action: FileMutation) =>
  [...fileKeys.root(scope), action] as const;

// A file action belongs to this visit. Never queue it for a later reconnect.
function fileOptions(access: Access, action: FileMutation) {
  return {
    networkMode: 'always',
    gcTime: 0,
    mutationKey: fileMutationKey(access.key, action),
    onMutate: () => {
      if (!access.isCurrent()) throw new ApiError('Сессия изменилась', { kind: 'aborted' });
    },
    meta: { invalidates: action === 'download' ? [] : [fileKeys.lists(access.key)] },
  } as const;
}

export const fileMutations = {
  confirm: (access: Access) =>
    mutationOptions({
      ...fileOptions(access, 'confirm'),
      mutationFn: confirmUpload,
    }),
  upload: (access: Access) =>
    mutationOptions({
      ...fileOptions(access, 'upload'),
      mutationFn: (input: UploadFileInput) => uploadFile(input, access),
    }),
  download: (access: Access) =>
    mutationOptions({
      ...fileOptions(access, 'download'),
      mutationFn: (input: FileActionInput) => downloadFile(input, access),
    }),
  delete: (access: Access) =>
    mutationOptions({
      ...fileOptions(access, 'delete'),
      mutationFn: deleteFile,
    }),
};
