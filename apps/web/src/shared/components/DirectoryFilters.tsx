import { SlidersHorizontal } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { cn } from '@shared/lib/css.utils';
import { Button } from '@shared/ui/button';

export function DirectoryFilters({ count, children }: { count: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <Button
        variant="outline"
        aria-label={count ? `Фильтры (${count})` : 'Фильтры'}
        className="min-w-11 px-3 @3xl/list:hidden"
        aria-controls={id}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal />
        <span className="hidden @md/list:inline">Фильтры</span>
        {count > 0 && <span>{count}</span>}
      </Button>
      <div
        id={id}
        className={cn(
          'min-w-0 basis-full flex-wrap gap-2 @3xl/list:contents',
          open ? 'flex' : 'hidden',
        )}
      >
        {children}
      </div>
    </>
  );
}
