export const auditEvents = {
  'audit.export': { category: 'SECURITY', entityType: null },
} as const satisfies Record<`audit.${string}`, unknown>;
