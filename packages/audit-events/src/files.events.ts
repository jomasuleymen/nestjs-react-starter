const file = { category: 'BUSINESS', entityType: 'File' } as const;

export const fileEvents = {
  'files.upload_expired': file,
  'files.storage_deleted': file,
  'files.upload_link_issued': file,
  'files.upload_completed': file,
  'files.download_link_issued': file,
  'files.delete_requested': file,
} as const satisfies Record<`files.${string}`, unknown>;
