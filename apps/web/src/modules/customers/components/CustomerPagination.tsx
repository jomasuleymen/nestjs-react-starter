import type { ReactTable } from '@tanstack/react-table';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@shared/ui/button';

import { pageSizes } from '../model/customers.constants';
import type { ChangeSearch, Customer } from '../model/customers.types';
import type { customerTableFeatures } from './customers.columns';

interface CustomerPaginationProps {
  pending: boolean;
  table: ReactTable<typeof customerTableFeatures, Customer>;
  onSearch: ChangeSearch;
}

export function CustomerPagination({ pending, table, onSearch }: CustomerPaginationProps) {
  const { pageIndex, pageSize } = table.state.pagination;
  const page = pageIndex + 1;
  const previousDisabled = pending || !table.getCanPreviousPage();
  const nextDisabled = pending || !table.getCanNextPage();
  const offset = pageIndex * pageSize;

  return (
    <footer className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-3 text-xs text-muted-foreground sm:px-5 sm:text-sm">
      <span role="status" className="tabular-nums">
        {offset + 1}–{offset + table.getRowModel().rows.length} из {table.getRowCount()}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1">
          <span className="hidden sm:inline">На странице</span>
          <select
            aria-label="Клиентов на странице"
            className="field w-auto px-2 sm:h-10"
            aria-disabled={pending}
            value={pageSize}
            onChange={(event) => {
              const next = pageSizes.find((value) => value === Number(event.target.value));
              if (!pending && next) onSearch({ size: next });
            }}
          >
            {pageSizes.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            aria-label="Предыдущая страница"
            aria-disabled={previousDisabled}
            className="border"
            onClick={() => !previousDisabled && onSearch({ page: page - 1 })}
          >
            <ChevronLeft />
          </Button>
          <span className="tabular-nums">
            {page} / {table.getPageCount()}
          </span>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Следующая страница"
            aria-disabled={nextDisabled}
            className="border"
            onClick={() => !nextDisabled && onSearch({ page: page + 1 })}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </footer>
  );
}
