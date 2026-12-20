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
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import { canKeepQueryData } from '@api/http';
import { History } from '@shared/components/History';
import { QueryFeedback } from '@shared/components/QueryFeedback';
import { Button } from '@shared/ui/button';
import { IconButton } from '@shared/ui/icon-button';
import { customerQueries } from '../api/customers.queries';
import type { CustomerService } from '../api/customers.api';
import { CustomerAvatar } from '../components/CustomerAvatar';
import { QueryState, RefreshWarning } from '../components/QueryState';
import { StatusBadge } from '../components/StatusBadge';
import { AssignCustomerDialog } from '../features/assign-customer/AssignCustomerDialog';
import { BulkCustomerStatus } from '../features/change-status/BulkCustomerStatus';
import { LazyCustomerEditor } from '../features/save-customer/LazyCustomerEditor';
import { RemoveCustomerDialog } from '../features/remove-customer/RemoveCustomerDialog';
import { formatDate } from '../lib/date.utils';
import type { CustomerSearch } from '../model/customers.types';

interface CustomerDetailsPageProps {
  id: string;
  service: CustomerService;
  search: CustomerSearch;
  onReturn: () => void;
}

export function CustomerDetailsPage({ id, service, search, onReturn }: CustomerDetailsPageProps) {
  const { data: customer, error, refetch } = useQuery(customerQueries.detail(service, id));
  const [dialog, setDialog] = useState<'edit' | 'notes' | 'remove' | 'assign'>();
  const canEdit = customer && service.access.can('customers.update', customer.assigneeId);
  const canDelete = customer && service.access.can('customers.delete', customer.assigneeId);
  const canAssign = customer && service.access.can('customers.assign', customer.assigneeId);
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
            <div className="flex flex-wrap items-center gap-2">
              <BulkCustomerStatus customers={[customer]} service={service} />
              {canEdit && (
                <Button onClick={() => setDialog('edit')}>
                  <Pencil />
                  Изменить
                </Button>
              )}
              {canDelete && (
                <IconButton
                  variant="outline"
                  className="text-destructive"
                  label="Удалить клиента"
                  onClick={() => setDialog('remove')}
                >
                  <Trash2 />
                </IconButton>
              )}
            </div>
          </header>
          <div className="grid gap-7 p-5 sm:p-7 md:grid-cols-2">
            <section className="min-w-0">
              <h2 className="mb-3 font-semibold">Данные клиента</h2>
              <dl className="divide-y text-sm wrap-anywhere">
                {(
                  [
                    [
                      UserRound,
                      'Ответственный',
                      <span className="flex flex-wrap items-center gap-2">
                        {customer.assigneeName}
                        {canAssign && (
                          <Button
                            variant="outline"
                            aria-label="Сменить ответственного"
                            onClick={() => setDialog('assign')}
                          >
                            Сменить
                          </Button>
                        )}
                      </span>,
                    ],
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
              {canEdit && !customer.notes && (
                <Button className="mt-4" variant="outline" onClick={() => setDialog('notes')}>
                  Добавить заметку
                </Button>
              )}
            </section>
          </div>
          {service.access.can('customers.history.view', customer.assigneeId) && (
            <CustomerHistory service={service} id={customer.id} />
          )}
          {canEdit && (dialog === 'edit' || dialog === 'notes') && (
            <LazyCustomerEditor
              focusNotes={dialog === 'notes'}
              service={service}
              customer={customer}
              onSaved={dismiss}
              onDismiss={dismiss}
            />
          )}
          {canAssign && dialog === 'assign' && (
            <AssignCustomerDialog
              service={service}
              customer={customer}
              onDismiss={dismiss}
              onAssigned={onReturn}
            />
          )}
          {canDelete && dialog === 'remove' && (
            <RemoveCustomerDialog
              customer={customer}
              service={service}
              onRemoved={onReturn}
              onDismiss={dismiss}
            />
          )}
        </article>
      )}
    </>
  );
}

function CustomerHistory({ service, id }: Pick<CustomerDetailsPageProps, 'service' | 'id'>) {
  const [page, setPage] = useState(1);
  const history = useQuery(customerQueries.history(service, id, page));
  return (
    <section className="border-t">
      <h2 className="p-5 font-semibold">История изменений</h2>
      <QueryFeedback query={history} />
      {history.data && canKeepQueryData(history.error) && (
        <History data={history.data} page={page} size={10} onPage={setPage} />
      )}
    </section>
  );
}
