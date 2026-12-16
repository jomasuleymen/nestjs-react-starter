import { cn } from '@shared/lib/css.utils';

import { statusLabels } from '../model/customers.constants';
import type { CustomerStatus } from '../model/customers.types';

const styles = {
  active: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
  lead: 'bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  archived: 'bg-muted text-muted-foreground',
};

export function StatusBadge({ status }: { status: CustomerStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
        styles[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {statusLabels[status]}
    </span>
  );
}
