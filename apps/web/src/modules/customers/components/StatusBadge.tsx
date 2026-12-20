import { cn } from '@shared/lib/css.utils';

import { statusLabels } from '../model/customers.constants';
import type { CustomerStatus } from '../model/customers.types';

const styles = {
  active: 'bg-accent text-accent-foreground',
  lead: 'bg-warning-surface text-warning',
  archived: 'bg-muted text-muted-foreground',
};

export function StatusBadge({ status }: { status: CustomerStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium',
        styles[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {statusLabels[status]}
    </span>
  );
}
