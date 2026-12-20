import type { UseQueryResult } from '@tanstack/react-query';

import { canKeepQueryData, isApiError } from '@api/http';
import { Button } from '@shared/ui/button';

export function QueryFeedback({ query }: { query: UseQueryResult }) {
  if (query.isPending)
    return (
      <p role="status" className="p-4 text-sm text-muted-foreground">
        Загрузка…
      </p>
    );
  if (!query.error) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 p-4 text-sm text-destructive">
      {query.data && canKeepQueryData(query.error)
        ? 'Данные могли устареть.'
        : isApiError(query.error)
          ? query.error.message
          : 'Не удалось загрузить данные.'}
      <Button variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>
        Повторить
      </Button>
    </div>
  );
}
