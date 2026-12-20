import { customerStatusAction } from '@starter/access';
import type { Access } from '@api/http';
import { statuses } from './customers.constants';
import type { Customer } from './customers.types';

export function allowedStatuses(access: Access, customers: Customer[]) {
  return statuses.filter(
    (target) =>
      customers.some((row) => row.status !== target) &&
      customers.every(
        (row) =>
          row.status === target ||
          access.can(customerStatusAction(row.status, target), row.assigneeId),
      ),
  );
}
