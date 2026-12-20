import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowRight, ChevronRight } from 'lucide-react';

import {
  type customerQueries,
  defaultSearch,
  CustomerAvatar,
  formatDate,
  StatusBadge,
} from '@modules/customers';
import { canKeepQueryData } from '@api/http';
import { Button } from '@shared/ui/button';
import { Skeleton } from '@shared/ui/skeleton';

const groups = [
  ['active', 'Активные', 'bg-success'],
  ['lead', 'Потенциальные', 'bg-lead'],
  ['archived', 'В архиве', 'bg-muted-foreground/60'],
] as const;

export function CustomerSummary({
  options,
  assigneeId,
}: {
  assigneeId?: string;
  options: ReturnType<typeof customerQueries.list>;
}) {
  const { data, error, refetch } = useQuery(options);
  const counts = canKeepQueryData(error) ? data?.counts : undefined;
  if (data?.counts === null && !error) return null;
  return (
    <section className="panel p-4 sm:p-5" aria-label="Клиенты">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Клиенты</h2>
        <Link
          to="/customers"
          search={defaultSearch}
          className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          Все клиенты <ArrowRight className="size-4" />
        </Link>
      </div>
      {error && (
        <div role="alert" className="mt-5 flex flex-wrap items-center gap-3 text-sm">
          {counts
            ? 'Не удалось обновить сводку. Данные могли устареть.'
            : 'Не удалось загрузить сводку.'}
          <Button variant="outline" onClick={() => void refetch()}>
            Повторить
          </Button>
        </div>
      )}
      {!error && !counts && (
        <div role="status" aria-label="Загрузка сводки" className="mt-3 grid gap-4">
          <Skeleton className="h-44 lg:h-20" />
          <Skeleton className="h-2" />
          <Skeleton className="h-10 w-2/3" />
        </div>
      )}
      {counts && data && (
        <>
          {assigneeId && (
            <p className="text-sm text-muted-foreground">Статистика по назначенным мне клиентам</p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {([['all', 'Всего', 'bg-primary'], ...groups] as const).map(
              ([status, label, color]) => (
                <Link
                  key={status}
                  to="/customers"
                  search={{ ...defaultSearch, status, assigneeId }}
                  className="group rounded-lg bg-muted/65 p-2 hover:bg-accent sm:p-3 xl:p-4"
                >
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground sm:text-sm">
                    <span
                      className={`hidden size-2 shrink-0 rounded-full min-[370px]:block ${color}`}
                    />
                    <span className="wrap-anywhere">{label}</span>
                  </span>
                  <span className="mt-1 block text-2xl font-semibold tabular-nums wrap-anywhere group-hover:text-primary">
                    {counts[status].toLocaleString('ru-RU')}
                  </span>
                </Link>
              ),
            )}
          </div>
          <div aria-hidden="true" className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-muted">
            {groups.map(([status, , color]) => (
              <span key={status} className={color} style={{ flexGrow: counts[status] }} />
            ))}
          </div>
          {data.items.length > 0 ? (
            <details className="group/recent mt-3">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold hover:text-primary">
                <ChevronRight className="size-4 shrink-0 group-open/recent:rotate-90" />
                Недавно добавленные клиенты
              </summary>
              <ul className="divide-y">
                {data.items.slice(0, 4).map((customer) => (
                  <li key={customer.id}>
                    <Link
                      to="/customers/$customerId"
                      params={{ customerId: customer.id }}
                      search={defaultSearch}
                      className="group flex items-center gap-3 py-2.5 text-sm"
                    >
                      <CustomerAvatar name={customer.name} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium group-hover:text-primary group-hover:underline">
                          {customer.name}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {customer.company || (
                            <span className="sm:hidden">{formatDate(customer.createdAt)}</span>
                          )}
                        </span>
                      </span>
                      <span className="hidden w-40 sm:block">
                        <StatusBadge status={customer.status} />
                      </span>
                      <time
                        dateTime={customer.createdAt}
                        className="hidden w-32 text-right text-xs text-muted-foreground sm:block"
                      >
                        {formatDate(customer.createdAt)}
                      </time>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              Здесь появятся недавно добавленные клиенты.
            </p>
          )}
        </>
      )}
    </section>
  );
}
