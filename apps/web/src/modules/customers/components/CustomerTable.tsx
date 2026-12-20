import { flexRender, useTable, type RowSelectionState } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { cn } from '@shared/lib/css.utils';
import { Button } from '@shared/ui/button';

import type { CustomerService } from '../api/customers.api';
import { BulkCustomerStatus } from '../features/change-status/BulkCustomerStatus';
import { allowedStatuses } from '../model/customers.policy';
import { sortFields } from '../model/customers.constants';
import type {
  ChangeSearch,
  Customer,
  CustomerList,
  CustomerSearch,
} from '../model/customers.types';
import { columnWidths, customerColumns, customerTableFeatures } from './customers.columns';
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
  const columns = useMemo(() => customerColumns(onEdit, service.access), [onEdit, service]);
  const table = useTable({
    features: customerTableFeatures,
    data: data.items,
    columns,
    enableRowSelection: (row) => allowedStatuses(service.access, [row.original]).length > 0,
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

  const selected = table.getSelectedRowModel().rows.map((row) => row.original);

  function clearSelection() {
    setRowSelection({});
    // Let the closing confirmation finish restoring focus first.
    requestAnimationFrame(() => header.current?.querySelector('input')?.focus());
  }

  return (
    <div>
      {!pending && selected.length > 0 && (
        <BulkCustomerStatus service={service} customers={selected} clear={clearSelection} />
      )}
      <table
        className="w-full table-fixed text-left text-sm [&_:focus]:scroll-mt-17"
        aria-label="Клиенты"
      >
        <thead ref={header} className="bg-sidebar text-muted-foreground">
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
                      'h-11 px-1 text-xs font-semibold @xl/list:px-2',
                      columnWidths[id],
                    )}
                    aria-sort={
                      direction ? (direction === 'asc' ? 'ascending' : 'descending') : undefined
                    }
                  >
                    {id === 'name' && (
                      <CompactSort
                        sort={sort}
                        order={order}
                        pending={pending}
                        onSearch={onSearch}
                      />
                    )}
                    {field ? (
                      <button
                        type="button"
                        className={cn(
                          'inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-sm hover:text-primary aria-disabled:opacity-60',
                          id === 'name' && 'hidden @4xl/list:inline-flex',
                        )}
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
                        <Icon className="size-4" aria-hidden="true" />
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
              className={cn(
                'border-t hover:bg-muted/60 focus-within:bg-muted/60',
                row.getIsSelected() && 'bg-accent/40',
              )}
            >
              {row.getAllCells().map((cell) => (
                <td
                  key={cell.id}
                  className={cn('px-1 py-2 @xl/list:px-2', columnWidths[cell.column.id])}
                >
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

type CompactSortProps = Pick<CustomerSearch, 'sort' | 'order'> &
  Pick<CustomerTableProps, 'pending' | 'onSearch'>;

function CompactSort({ sort, order, pending, onSearch }: CompactSortProps) {
  const labels = { createdAt: 'По дате', name: 'По имени', company: 'По компании' };
  return (
    <div className="flex items-center gap-1 text-sm @4xl/list:hidden">
      <select
        aria-label="Сортировка клиентов"
        aria-disabled={pending}
        className="h-11 min-w-0 flex-1 bg-transparent font-medium text-foreground"
        value={sort}
        onChange={(event) => {
          const field = sortFields.find((key) => key === event.target.value);
          if (!pending && field)
            onSearch({
              sort: field,
              order: field === 'createdAt' ? 'desc' : 'asc',
            });
        }}
      >
        {sortFields.map((key) => (
          <option key={key} value={key}>
            {labels[key]}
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
  );
}
