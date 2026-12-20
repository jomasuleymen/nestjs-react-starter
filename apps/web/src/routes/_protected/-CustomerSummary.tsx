import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowRight, ChevronRight } from 'lucide-react';

import { type customerQueries, defaultSearch } from '@modules/customers';
import { canKeepQueryData } from '@api/http';
import { Button } from '@shared/ui/button';
import { Skeleton } from '@shared/ui/skeleton';

const groups = [
  ['active', 'Активные', 'bg-primary'],
  ['lead', 'Потенциальные', 'bg-lead'],
  ['archived', 'В архиве', 'bg-muted-foreground/60'],
] as const;

export function CustomerSummary({
  options,
  ownStatistics,
}: {
  ownStatistics: boolean;
  options: ReturnType<typeof customerQueries.list>;
}) {
  const { data, error, refetch } = useQuery(options);
  const counts = canKeepQueryData(error) ? data?.counts : undefined;
  if (data?.counts === null && !error) return null;
  return (
    <section className="panel p-4 sm:p-6" aria-label="Клиенты">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          Клиенты
          {ownStatistics && (
            <span className="text-xs font-normal text-muted-foreground">Назначенные мне</span>
          )}
        </h2>
        <Link
          to="/customers"
          search={defaultSearch}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline"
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
          <Skeleton className="h-10 w-16" />
          <Skeleton className="h-2" />
          <Skeleton className="h-36" />
        </div>
      )}
      {counts && (
        <>
          <p className="mt-3 text-4xl font-semibold tracking-tight tabular-nums">
            {counts.all.toLocaleString('ru-RU')}
          </p>
          <div
            aria-hidden="true"
            className="mt-4 mb-5 flex h-2 overflow-hidden rounded-full bg-muted"
          >
            {groups.map(([status, , color]) => (
              <span key={status} className={color} style={{ flexGrow: counts[status] }} />
            ))}
          </div>
          <div className="divide-y">
            {groups.map(([status, label, color]) => (
              <Link
                key={status}
                to="/customers"
                search={{ ...defaultSearch, status }}
                className="group flex min-h-13 items-center gap-3 text-sm hover:text-primary"
              >
                <span className={`size-2 shrink-0 rounded-full ${color}`} />
                <span className="wrap-anywhere group-hover:underline">{label}</span>
                <span className="ml-auto font-semibold tabular-nums">
                  {counts[status].toLocaleString('ru-RU')}
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
