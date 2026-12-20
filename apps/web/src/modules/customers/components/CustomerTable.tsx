import { flexRender, useTable, type RowSelectionState } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { cn } from '@shared/lib/css.utils';
import { Button } from '@shared/ui/button';

import type { CustomerService } from '../api/customers.api';
import { BulkCustomerStatus } from '../features/change-status/BulkCustomerStatus';
import { sortFields } from '../model/customers.constants';
import type {
  ChangeSearch,
  Customer,
  CustomerList,
  CustomerSearch,
} from '../model/customers.types';
import {
  columnWidths,
  customerColumns,
  customerTableFeatures,
  sortLabels,
} from './customers.columns';
import { CustomerPagination } from './CustomerPagination';

interface CustomerTableProps {
  selectionKey: string;
  pending: boolean;
  service: CustomerService;
  data: CustomerList & { search: CustomerSearch };
  onSearch: ChangeSearch;
  onEdit: (customer: Customer) => void;
}

export function CustomerTable({
  selectionKey,
  pending,
  service,
  data,
  onSearch,
  onEdit,
}: CustomerTableProps) {
  const { page, size, sort, order } = data.search;
  const header = useRef<HTMLTableSectionElement>(null);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const columns = useMemo(() => customerColumns(onEdit), [onEdit]);
  const table = useTable({
    features: customerTableFeatures,
    data: data.items,
    columns,
    getRowId: (row) => row.id,
    manualPagination: true,
    rowCount: data.total,
    manualSorting: true,
    enableSortingRemoval: false,
    onRowSelectionChange: setRowSelection,
    state: {
      pagination: { pageIndex: page - 1, pageSize: size },
      sorting: [{ id: sort, desc: order === 'desc' }],
      rowSelection,
    },
  });
  // Keep the navigation controls mounted while discarding selection across views.
  useLayoutEffect(() => {
    setRowSelection({});
  }, [selectionKey]);

  const selected = table.getSelectedRowModel().rows.map((row) => row.id);
  const restoreFocus = useRef(false);
  function clearSelection() {
    restoreFocus.current = true;
    setRowSelection({});
  }

  useLayoutEffect(() => {
    if (restoreFocus.current && !selected.length) {
      restoreFocus.current = false;
      header.current?.querySelector('input')?.focus();
    }
  }, [selected.length]);

  return (
    <div className="rounded-2xl border">
      <div className="flex items-center gap-2 border-b px-3 py-2 text-sm lg:hidden">
        <label htmlFor="customer-sort" className="text-muted-foreground">
          Сортировка
        </label>
        <select
          id="customer-sort"
          aria-disabled={pending}
          className="h-10 min-w-0 flex-1 rounded-md bg-background"
          value={sort}
          onChange={(event) => {
            const field = sortFields.find((key) => key === event.target.value);
            if (!pending && field)
              onSearch({ sort: field, order: field === 'createdAt' ? 'desc' : 'asc' });
          }}
        >
          {sortFields.map((key) => (
            <option key={key} value={key}>
              {sortLabels[key]}
            </option>
          ))}
        </select>
        <Button
          size="icon"
          variant="ghost"
          aria-label={order === 'asc' ? 'Сортировать по убыванию' : 'Сортировать по возрастанию'}
          aria-disabled={pending}
          onClick={() => !pending && onSearch({ order: order === 'asc' ? 'desc' : 'asc' })}
        >
          {order === 'asc' ? <ArrowUp /> : <ArrowDown />}
        </Button>
      </div>
      {!pending && selected.length > 0 && (
        <BulkCustomerStatus service={service} ids={selected} clear={clearSelection} />
      )}
      <table className="w-full table-fixed text-left text-sm" aria-label="Клиенты">
        <thead ref={header} className="bg-muted text-muted-foreground">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const { column, id } = header;
                const direction = column.getIsSorted();
                const Icon =
                  direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ArrowUpDown;
                const field = sortFields.find((key) => key === column.id);
                const title = flexRender(column.columnDef.header, header.getContext());
                return (
                  <th
                    scope="col"
                    inert={pending && id === 'select'}
                    key={id}
                    className={cn(
                      'h-12 px-2 font-medium first:rounded-tl-2xl last:rounded-tr-2xl',
                      columnWidths[id],
                    )}
                    aria-sort={
                      direction ? (direction === 'asc' ? 'ascending' : 'descending') : undefined
                    }
                  >
                    {field ? (
                      <button
                        type="button"
                        className="inline-flex h-10 cursor-pointer items-center gap-1.5 hover:text-foreground"
                        aria-disabled={pending}
                        onClick={() =>
                          !pending &&
                          onSearch({
                            sort: field,
                            order: column.getNextSortingOrder() === 'desc' ? 'desc' : 'asc',
                          })
                        }
                      >
                        {title}
                        <Icon className="size-3.5" aria-hidden="true" />
                      </button>
                    ) : (
                      title
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody inert={pending}>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              className={cn('border-t hover:bg-muted/60', row.getIsSelected() && 'bg-accent/50')}
            >
              {row.getAllCells().map((cell) => (
                <td key={cell.id} className={cn('px-2 py-3', columnWidths[cell.column.id])}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <CustomerPagination pending={pending} table={table} onSearch={onSearch} />
    </div>
  );
}
