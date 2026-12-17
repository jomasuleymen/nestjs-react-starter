import type { ValueOf } from '@shared/api/query';

export const fileKeys = {
  confirm: ['files', 'confirm'],
  upload: ['files', 'upload'],
  download: ['files', 'download'],
  delete: ['files', 'delete'],
} as const;

declare module '@shared/api/query' {
  interface MutationKeys {
    files: ValueOf<typeof fileKeys>;
  }
}
