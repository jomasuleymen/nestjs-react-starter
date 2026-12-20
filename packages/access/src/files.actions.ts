export const fileActions = [
  'files.view',
  'files.upload',
  'files.download',
  'files.delete',
] as const satisfies readonly `files.${string}`[];
