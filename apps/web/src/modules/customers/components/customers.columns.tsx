import { Link } from '@tanstack/react-router';
import {
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  type ColumnDef,
} from '@tanstack/react-table';
import { Pencil } from 'lucide-react';

import type { Access } from '@api/http';
import { Button } from '@shared/ui/button';

import { formatDate } from '../lib/date.utils';
import type { Customer } from '../model/customers.types';
import { CustomerAvatar } from './CustomerAvatar';
import { StatusBadge } from './StatusBadge';

export const columnWidths: Record<string, string> = {
  select: 'w-13 text-center @xl/list:w-14',
  company: 'hidden w-[19%] @2xl/list:table-cell',
  status: 'hidden w-40 @xl/list:table-cell',
  createdAt: 'hidden w-36 @4xl/list:table-cell',
  edit: 'w-13 @xl/list:w-16',
};

export const sortLabels = { name: 'Клиент', company: 'Компания', createdAt: 'Добавлен' };

export const customerTableFeatures = tableFeatures({
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
});

export function customerColumns(
  onEdit: (customer: Customer) => void,
  access: Access,
): ColumnDef<typeof customerTableFeatures, Customer>[] {
  return [
    {
      id: 'select',
      header: ({ table }) =>
        table.getRowModel().rows.some((row) => row.getCanSelect()) && (
          <label className="inline-grid size-11 cursor-pointer place-items-center align-middle">
            <input
              type="checkbox"
              aria-label="Выбрать всех на странице"
              className="size-4.5 cursor-pointer rounded accent-primary"
              ref={(node) => {
                if (node) node.indeterminate = table.getIsSomeRowsSelected();
              }}
              checked={table.getIsAllRowsSelected()}
              onChange={table.getToggleAllRowsSelectedHandler()}
            />
          </label>
        ),
      cell: ({ row }) =>
        row.getCanSelect() && (
          <label className="inline-grid size-11 cursor-pointer place-items-center align-middle">
            <input
              type="checkbox"
              className="size-4.5 cursor-pointer rounded accent-primary"
              aria-label={'Выбрать ' + row.original.name}
              checked={row.getIsSelected()}
              onChange={row.getToggleSelectedHandler()}
            />
          </label>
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
          className="group flex min-h-11 items-center gap-3 rounded-md"
        >
          <div className="hidden @sm/list:block">
            <CustomerAvatar name={customer.name} />
          </div>
          <div className="min-w-0">
            <div
              title={customer.name}
              className="truncate font-semibold group-hover:text-primary group-hover:underline"
            >
              {customer.name}
            </div>
            <div title={customer.email} className="mt-0.5 truncate text-xs text-muted-foreground">
              {customer.email}
            </div>
            <div
              className="mt-0.5 truncate text-xs text-muted-foreground"
              title={customer.assigneeName}
            >
              Ответственный · {customer.assigneeName}
            </div>
            {customer.company && (
              <div
                title={customer.company}
                className="mt-1 truncate text-xs text-muted-foreground @2xl/list:hidden"
              >
                {customer.company}
              </div>
            )}
            <div className="mt-1.5 @xl/list:hidden">
              <StatusBadge status={customer.status} />
            </div>
          </div>
        </Link>
      ),
    },
    {
      accessorKey: 'company',
      header: sortLabels.company,
      cell: ({ row }) => (
        <div className="truncate" title={row.original.company ?? undefined}>
          {row.original.company || '—'}
        </div>
      ),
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
        <time
          className="text-xs text-muted-foreground tabular-nums"
          dateTime={row.original.createdAt}
        >
          {formatDate(row.original.createdAt)}
        </time>
      ),
    },
    {
      id: 'edit',
      header: () => <span className="sr-only">Действия</span>,
      cell: ({ row }) =>
        access.can('customers.update', row.original.assigneeId) && (
          <Button
            size="icon"
            variant="ghost"
            className="text-muted-foreground"
            aria-label={'Изменить ' + row.original.name}
            onClick={() => onEdit(row.original)}
          >
            <Pencil />
          </Button>
        ),
    },
  ];
}
