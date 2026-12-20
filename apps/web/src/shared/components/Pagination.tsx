import type { ReactNode } from 'react';
import { pageCount, pageSizes, type PageSize } from '@shared/lib/pagination';
import { Button } from '@shared/ui/button';

interface PageSizeSelectProps {
  id?: string;
  label: string;
  size: number;
  pending?: boolean;
  compact?: boolean;
  onChange: (size: PageSize) => void;
}

export function PageSizeSelect({
  id,
  label,
  size,
  pending,
  compact,
  onChange,
}: PageSizeSelectProps) {
  return (
    <select
      id={id}
      className="field w-auto px-2 sm:h-10"
      aria-label={label}
      value={size}
      aria-disabled={pending}
      onChange={(event) => {
        const next = pageSizes.find((value) => value === Number(event.target.value));
        if (!pending && next && next !== size) onChange(next);
      }}
    >
      {pageSizes.map((value) => (
        <option key={value} value={value}>
          {value}
          {!compact && ' на странице'}
        </option>
      ))}
    </select>
  );
}

interface PaginationProps {
  page: number;
  size: number;
  total: number;
  pageSizeControl?: ReactNode;
  pending?: boolean;
  onPage: (page: number) => void;
}

export function Pagination({
  page,
  size,
  total,
  pending,
  pageSizeControl,
  onPage,
}: PaginationProps) {
  const pages = pageCount(total, size);
  if (!pending && total === 0 && page === 1 && !pageSizeControl) return null;
  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 border-t p-4 text-sm">
      <span role="status" className="text-muted-foreground">
        Всего {pending ? '…' : total}
      </span>
      {pageSizeControl}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          aria-disabled={pending || page <= 1}
          onClick={() => !pending && page > 1 && onPage(Math.min(pages, page - 1))}
        >
          Назад
        </Button>
        <span className="tabular-nums">
          {page} / {pending ? '…' : pages}
        </span>
        <Button
          variant="outline"
          aria-disabled={pending || page >= pages}
          onClick={() => !pending && page < pages && onPage(page + 1)}
        >
          Далее
        </Button>
      </div>
    </footer>
  );
}
