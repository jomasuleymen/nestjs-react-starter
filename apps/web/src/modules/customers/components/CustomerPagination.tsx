import type { Table } from '@tanstack/react-table';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@shared/ui/button';

import { pageSizes } from '../model/customers.constants';
import type { ChangeSearch, Customer } from '../model/customers.types';

interface CustomerPaginationProps {
  table: Table<Customer>;
  onSearch: ChangeSearch;
}

export function CustomerPagination({ table, onSearch }: CustomerPaginationProps) {
  const { pageIndex, pageSize } = table.getState().pagination;
  const page = pageIndex + 1;
  const offset = pageIndex * pageSize;

  return (
    <footer className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-sm text-muted-foreground sm:px-5">
      <span className="tabular-nums">
        {offset + 1}–{offset + table.getRowModel().rows.length} из {table.getRowCount()}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1">
          <span className="hidden sm:inline">На странице</span>
          <select
            aria-label="Клиентов на странице"
            className="h-10 rounded-lg border bg-background px-2 text-foreground"
            value={pageSize}
            onChange={(event) => {
              const next = pageSizes.find((value) => value === Number(event.target.value));
              if (next) onSearch({ size: next });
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
            disabled={!table.getCanPreviousPage()}
            onClick={() => onSearch({ page: page - 1 })}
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
            disabled={!table.getCanNextPage()}
            onClick={() => onSearch({ page: page + 1 })}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </footer>
  );
}
