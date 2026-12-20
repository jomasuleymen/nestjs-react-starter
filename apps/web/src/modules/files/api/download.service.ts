import { ApiError, type Access } from '@api/http';

import { getDownloadUrl } from './files.api';
import type { FileActionInput } from '../model/files.types';

const triggerBrowserDownload = (url: string): void => {
  const link = document.createElement('a');
  link.href = url;
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.append(link);
  link.click();
  link.remove();
};

export async function downloadFile(input: FileActionInput, access?: Access) {
  const download = await getDownloadUrl(input);
  if (input.signal?.aborted || (access && !access.isCurrent()))
    throw new ApiError('Скачивание отменено', { kind: 'aborted' });
  triggerBrowserDownload(download.downloadUrl);
  return download;
}
