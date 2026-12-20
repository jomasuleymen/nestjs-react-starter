import { cn } from '@shared/lib/css.utils';
export function Skeleton({ className }: { className?: string }) {
  return (
    <div data-slot="skeleton" aria-hidden="true" className={cn('rounded-md bg-muted', className)} />
  );
}
