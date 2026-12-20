import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Mail,
  NotebookPen,
  Pencil,
  Phone,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { canKeepQueryData } from '@shared/api/query';
import { Button } from '@shared/ui/button';
import { customerOptions } from '../api/customers.queries';
import type { CustomerService } from '../api/customers.api';
import { CustomerAvatar } from '../components/CustomerAvatar';
import { QueryState, RefreshWarning } from '../components/QueryState';
import { StatusBadge } from '../components/StatusBadge';
import { LazyCustomerEditor } from '../features/save-customer/LazyCustomerEditor';
import { RemoveCustomerDialog } from '../features/remove-customer/RemoveCustomerDialog';
import { formatDate } from '../lib/date.utils';
import type { CustomerSearch } from '../model/customers.types';

interface CustomerDetailsPageProps {
  id: string;
  service: CustomerService;
  search: CustomerSearch;
  onRemoved: () => void;
}

export function CustomerDetailsPage({ id, service, search, onRemoved }: CustomerDetailsPageProps) {
  const { data: customer, error, refetch } = useQuery(customerOptions(service, id));
  const [dialog, setDialog] = useState<'edit' | 'notes' | 'remove'>();
  const dismiss = () => setDialog(undefined);
  return (
    <>
      <Link
        to="/customers"
        search={search}
        className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="size-4" />К списку клиентов
      </Link>
      {!customer || !canKeepQueryData(error) ? (
        <QueryState error={error} retry={() => void refetch()} />
      ) : (
        <article className="panel overflow-clip">
          {error && <RefreshWarning retry={() => void refetch()} />}
          <header className="flex flex-wrap items-start gap-4 border-b sm:items-center bg-sidebar p-5 sm:p-7">
            <CustomerAvatar large name={customer.name} />
            <div className="min-w-0 flex-1 basis-40">
              <h1 className="mb-2 text-xl sm:text-2xl font-semibold tracking-tight">
                {customer.name}
              </h1>
              <StatusBadge status={customer.status} />
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setDialog('edit')}>
                <Pencil />
                Изменить
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="text-destructive"
                aria-label="Удалить клиента"
                onClick={() => setDialog('remove')}
              >
                <Trash2 />
              </Button>
            </div>
          </header>
          <div className="grid gap-7 p-5 sm:p-7 md:grid-cols-2">
            <section className="min-w-0">
              <h2 className="mb-3 font-semibold">Данные клиента</h2>
              <dl className="divide-y text-sm wrap-anywhere">
                {(
                  [
                    [Building2, 'Компания', customer.company || 'Не указана'],
                    [
                      Mail,
                      'Электронная почта',
                      <a className="text-primary hover:underline" href={`mailto:${customer.email}`}>
                        {customer.email}
                      </a>,
                    ],
                    [
                      Phone,
                      'Телефон',
                      customer.phone ? (
                        <a
                          className="text-primary hover:underline"
                          href={`tel:${customer.phone.replace(/[^+0-9]/g, '')}`}
                        >
                          {customer.phone}
                        </a>
                      ) : (
                        'Не указан'
                      ),
                    ],
                    [
                      CalendarDays,
                      'Дата добавления',
                      <time dateTime={customer.createdAt}>{formatDate(customer.createdAt)}</time>,
                    ],
                  ] as const
                ).map(([Icon, label, value]) => (
                  <div key={label} className="grid gap-1 py-3">
                    <dt className="flex items-center gap-2 text-muted-foreground">
                      <Icon className="size-4" />
                      {label}
                    </dt>
                    <dd className="ml-6 font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="min-w-0 border-t pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-7">
              <h2 className="flex items-center gap-2 font-semibold">
                <NotebookPen className="size-5 text-primary" />
                Заметка
              </h2>
              <p className="mt-4 text-sm leading-6 whitespace-pre-wrap text-muted-foreground">
                {customer.notes || 'Заметок пока нет'}
              </p>
              {!customer.notes && (
                <Button className="mt-4" variant="outline" onClick={() => setDialog('notes')}>
                  Добавить заметку
                </Button>
              )}
            </section>
          </div>
          {(dialog === 'edit' || dialog === 'notes') && (
            <LazyCustomerEditor
              focusNotes={dialog === 'notes'}
              service={service}
              customer={customer}
              onSaved={dismiss}
              onDismiss={dismiss}
            />
          )}
          {dialog === 'remove' && (
            <RemoveCustomerDialog
              customer={customer}
              service={service}
              onRemoved={onRemoved}
              onDismiss={dismiss}
            />
          )}
        </article>
      )}
    </>
  );
}
