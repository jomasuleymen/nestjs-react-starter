type CustomerStatus = 'lead' | 'active' | 'archived';

export function customerStatusAction(from: CustomerStatus, to: CustomerStatus) {
  if (to === 'archived') return 'customers.archive';
  if (from === 'archived') return 'customers.restore';
  return 'customers.update';
}
