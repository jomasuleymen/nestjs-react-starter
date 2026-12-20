const scopedActions = [
  'customers.view',
  'customers.update',
  'customers.archive',
  'customers.restore',
  'customers.statistics',
  'customers.assign',
  'customers.delete',
  'customers.history.view',
] as const;

export const customerPolicy = {
  actions: [
    'customers.create',
    ...scopedActions,
  ] as const satisfies readonly `customers.${string}`[],
  subject: 'Customer',
  scoped: new Set<string>(scopedActions),
  own: (userId: string) => ({ assigneeId: userId }),
} as const;

type CustomerStatus = 'lead' | 'active' | 'archived';

export function customerStatusAction(from: CustomerStatus, to: CustomerStatus) {
  if (to === 'archived') return 'customers.archive';
  if (from === 'archived') return 'customers.restore';
  return 'customers.update';
}
