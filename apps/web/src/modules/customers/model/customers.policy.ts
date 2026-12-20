import type { Access } from '@api/http';
import { statuses } from './customers.constants';
import type { Customer, CustomerStatus } from './customers.types';

function transition(from: CustomerStatus, to: CustomerStatus) {
  if (to === 'archived') return 'customers.archive';
  if (from === 'archived') return 'customers.restore';
  return 'customers.update';
}

export function allowedStatuses(access: Access, customers: Customer[]) {
  return statuses.filter(
    (target) =>
      customers.some((row) => row.status !== target) &&
      customers.every(
        (row) =>
          row.status === target || access.can(transition(row.status, target), row.assigneeId),
      ),
  );
}
