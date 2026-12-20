import { CircleAlert } from 'lucide-react';
import { isApiError } from '@api/http';
import { Button } from '@shared/ui/button';
import { Skeleton } from '@shared/ui/skeleton';

export function RefreshWarning({ retry }: { retry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 bg-warning-surface p-4 text-sm text-warning"
    >
      <CircleAlert className="size-5" />
      Данные могли устареть. Обновить не удалось.
      <Button variant="outline" className="ml-auto" onClick={retry}>
        Повторить
      </Button>
    </div>
  );
}

export function QueryState({
  error,
  retry,
  rows,
}: {
  error: Error | null;
  retry: () => void;
  rows?: number;
}) {
  if (!error)
    return (
      <div role="status" aria-label="Загрузка клиентов">
        {rows ? (
          <>
            <Skeleton className="h-11 rounded-none" />
            {Array.from({ length: rows }, (_, i) => (
              <div
                key={i}
                className="flex h-[105px] items-center gap-4 border-t px-5 @xl/list:h-[75px] @2xl/list:h-[61px]"
              >
                <Skeleton className="size-4" />
                <Skeleton className="hidden size-9 rounded-full @sm/list:block" />
                <div className="grid flex-1 gap-2">
                  <Skeleton className="h-4 w-3/5" />
                  <Skeleton className="h-3 w-4/5" />
                </div>
                <Skeleton className="hidden h-4 w-[19%] @2xl/list:block" />
                <Skeleton className="hidden h-6 w-28 @xl/list:block" />
                <Skeleton className="hidden h-4 w-36 @4xl/list:block" />
                <Skeleton className="size-5" />
              </div>
            ))}
          </>
        ) : (
          <div className="panel p-6">
            <div className="flex items-center gap-4">
              <Skeleton className="size-16 rounded-full" />
              <Skeleton className="h-8 w-1/2" />
            </div>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <Skeleton className="h-56" />
              <Skeleton className="h-56" />
            </div>
          </div>
        )}
      </div>
    );
  const Heading = rows ? 'h2' : 'h1';
  const missing = isApiError(error) && error.status === 404;
  return (
    <div
      role="alert"
      className="grid min-h-64 place-content-center justify-items-center gap-3 p-6 text-center"
    >
      <CircleAlert className="size-6 text-destructive" />
      <Heading className="font-semibold">
        {isApiError(error) ? error.message : 'Не удалось загрузить данные'}
      </Heading>
      {missing ? (
        <p className="text-sm text-muted-foreground">Запись удалена или демоданные сброшены.</p>
      ) : (
        <Button variant="outline" onClick={retry}>
          Повторить
        </Button>
      )}
    </div>
  );
}
