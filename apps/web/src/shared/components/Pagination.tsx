import { Button } from '@shared/ui/button';

interface PaginationProps {
  page: number;
  size: number;
  total: number;
  pending?: boolean;
  onPage: (page: number) => void;
}

export function Pagination({ page, size, total, pending, onPage }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 border-t p-4 text-sm">
      <span role="status" className="text-muted-foreground">
        Всего {pending ? '…' : total}
      </span>
      <div className="flex items-center gap-2">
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
