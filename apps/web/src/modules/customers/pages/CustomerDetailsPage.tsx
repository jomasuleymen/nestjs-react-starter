import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, CalendarDays, Mail, Pencil, Phone, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@shared/ui/button';

import { canKeepCustomerData, customerOptions } from '../api/customers.queries';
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
  const [dialog, setDialog] = useState<'edit' | 'remove'>();
  const dismiss = () => setDialog(undefined);

  return (
    <>
      <Link
        to="/customers"
        search={search}
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />К списку клиентов
      </Link>
      {!customer || !canKeepCustomerData(error) ? (
        <QueryState error={error} retry={() => void refetch()} />
      ) : (
        <article className="rounded-2xl border">
          {error && <RefreshWarning retry={() => void refetch()} />}
          <header className="flex flex-wrap items-center gap-4 border-b p-5 sm:p-8">
            <CustomerAvatar large name={customer.name} />
            <div className="min-w-0 flex-1 basis-44">
              <h1 className="mb-2 text-2xl font-semibold tracking-tight wrap-anywhere">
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
                variant="ghost"
                size="icon"
                className="text-destructive"
                aria-label="Удалить клиента"
                title="Удалить клиента"
                onClick={() => setDialog('remove')}
              >
                <Trash2 />
              </Button>
            </div>
          </header>
          <div className="grid gap-8 p-5 sm:p-8 md:grid-cols-2">
            <dl className="grid min-w-0 gap-5 text-sm wrap-anywhere">
              <div>
                <dt className="mb-1 text-muted-foreground">Компания</dt>
                <dd>{customer.company || 'Не указана'}</dd>
              </div>
              <div>
                <dt className="mb-1 flex items-center gap-2 text-muted-foreground">
                  <Mail className="size-4" />
                  Электронная почта
                </dt>
                <dd>{customer.email}</dd>
              </div>
              <div>
                <dt className="mb-1 flex items-center gap-2 text-muted-foreground">
                  <Phone className="size-4" />
                  Телефон
                </dt>
                <dd>{customer.phone || 'Не указан'}</dd>
              </div>
              <div>
                <dt className="mb-1 flex items-center gap-2 text-muted-foreground">
                  <CalendarDays className="size-4" />
                  Дата добавления
                </dt>
                <dd>
                  <time dateTime={customer.createdAt}>{formatDate(customer.createdAt)}</time>
                </dd>
              </div>
            </dl>
            <section className="rounded-xl bg-muted p-5">
              <h2 className="font-semibold">Заметка</h2>
              <p className="mt-3 text-sm leading-6 whitespace-pre-wrap text-muted-foreground wrap-anywhere">
                {customer.notes || 'Заметок пока нет'}
              </p>
            </section>
          </div>
          {dialog === 'edit' && (
            <LazyCustomerEditor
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
