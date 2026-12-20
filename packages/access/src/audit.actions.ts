export const auditActions = [
  'audit.view',
  'audit.export',
] as const satisfies readonly `audit.${string}`[];
