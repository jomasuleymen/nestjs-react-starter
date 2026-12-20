import { lazy } from 'react';

export { fileSearch } from './model/files.schemas';
export { fileQueries } from './api/files.queries';

/** @public Embed the uploader in another route without loading it in route guards. */
export const FileUploadList = lazy(async () => ({
  default: (await import('./features/upload/FileUploadList')).FileUploadList,
}));
