import { LoaderCircle } from 'lucide-react';

import { isApiError } from '@api/http';
import { Button } from '@shared/ui/button';

export function RefreshWarning({ retry }: { retry: () => void }) {
  return (
    <div
      role="alert"
      className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm"
    >
      Не удалось обновить данные. Показаны последние загруженные данные.
      <Button variant="ghost" onClick={retry}>
        Повторить
      </Button>
    </div>
  );
}

export function QueryState({ error, retry }: { error: Error | null; retry: () => void }) {
  if (!error) {
    return (
      <div
        role="status"
        className="flex min-h-52 items-center justify-center gap-2 text-sm text-muted-foreground"
      >
        <LoaderCircle className="size-5 motion-safe:animate-spin" aria-hidden="true" />
        Загрузка…
      </div>
    );
  }

  const missing = isApiError(error) && error.status === 404;
  return (
    <div
      role="alert"
      className="grid min-h-52 place-content-center justify-items-center gap-3 text-center"
    >
      <p className="font-medium">
        {isApiError(error) ? error.message : 'Не удалось загрузить данные'}
      </p>
      {missing ? (
        <p className="text-sm text-muted-foreground">Запись удалена или демоданные сброшены.</p>
      ) : (
        <Button variant="ghost" onClick={retry}>
          Повторить
        </Button>
      )}
    </div>
  );
}
