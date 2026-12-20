import { Link } from '@tanstack/react-router';
import {
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  type ColumnDef,
} from '@tanstack/react-table';
import { Pencil } from 'lucide-react';

import { Button } from '@shared/ui/button';

import { formatDate } from '../lib/date.utils';
import type { Customer } from '../model/customers.types';
import { CustomerAvatar } from './CustomerAvatar';
import { StatusBadge } from './StatusBadge';

export const columnWidths: Record<string, string> = {
  select: 'w-11 text-center sm:w-14',
  company: 'hidden w-[19%] md:table-cell',
  status: 'hidden w-44 sm:table-cell',
  createdAt: 'hidden w-40 lg:table-cell',
  edit: 'w-14 sm:w-16',
};

export const sortLabels = { name: 'Клиент', company: 'Компания', createdAt: 'Добавлен' };

export const customerTableFeatures = tableFeatures({
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
});

export function customerColumns(
  onEdit: (customer: Customer) => void,
): ColumnDef<typeof customerTableFeatures, Customer>[] {
  return [
    {
      id: 'select',
      header: ({ table }) => (
        <input
          type="checkbox"
          aria-label="Выбрать всех на странице"
          className="size-4 cursor-pointer accent-primary"
          ref={(node) => {
            if (node) node.indeterminate = table.getIsSomeRowsSelected();
          }}
          checked={table.getIsAllRowsSelected()}
          onChange={table.getToggleAllRowsSelectedHandler()}
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          className="size-4 cursor-pointer accent-primary"
          aria-label={'Выбрать ' + row.original.name}
          checked={row.getIsSelected()}
          onChange={row.getToggleSelectedHandler()}
        />
      ),
    },
    {
      accessorKey: 'name',
      header: sortLabels.name,
      cell: ({ row: { original: customer } }) => (
        <Link
          from="/customers/"
          to="/customers/$customerId"
          params={{ customerId: customer.id }}
          search={true}
          className="group flex items-center gap-3 rounded-md"
        >
          <div className="hidden min-[400px]:block">
            <CustomerAvatar name={customer.name} />
          </div>
          <div className="min-w-0">
            <div className="truncate font-medium group-hover:text-primary group-hover:underline">
              {customer.name}
            </div>
            <div className="mt-0.5 truncate text-sm text-muted-foreground">{customer.email}</div>
            {customer.company && (
              <div className="mt-1 truncate text-xs text-muted-foreground md:hidden">
                {customer.company}
              </div>
            )}
            <div className="mt-2 sm:hidden">
              <StatusBadge status={customer.status} />
            </div>
          </div>
        </Link>
      ),
    },
    {
      accessorKey: 'company',
      header: sortLabels.company,
      cell: ({ row }) => <div className="truncate">{row.original.company || '—'}</div>,
    },
    {
      accessorKey: 'status',
      header: 'Статус',
      enableSorting: false,
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      accessorKey: 'createdAt',
      header: sortLabels.createdAt,
      cell: ({ row }) => (
        <time className="text-muted-foreground" dateTime={row.original.createdAt}>
          {formatDate(row.original.createdAt)}
        </time>
      ),
    },
    {
      id: 'edit',
      header: () => <span className="sr-only">Действия</span>,
      cell: ({ row }) => (
        <Button
          size="icon"
          variant="ghost"
          className="text-muted-foreground"
          title="Изменить клиента"
          aria-label={'Изменить ' + row.original.name}
          onClick={() => onEdit(row.original)}
        >
          <Pencil />
        </Button>
      ),
    },
  ];
}
