import { useMutation, useQuery } from '@tanstack/react-query';
import type { SessionDto } from '@starter/api-client';
import { useState } from 'react';
import { canKeepQueryData } from '@api/http';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { Button } from '@shared/ui/button';
import { authMutations } from '../../api/auth.mutations';
import { authQueries } from '../../api/auth.queries';

export function Sessions({ scope }: { scope: string }) {
  const query = useQuery(authQueries.sessions(scope));
  const revoke = useMutation(authMutations.revoke(scope));
  const [selected, setSelected] = useState<SessionDto>();
  const sessions = canKeepQueryData(query.error) ? query.data : undefined;

  return (
    <section className="panel mt-5 p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Активные сеансы</h2>
      {query.isPending && <p role="status">Загрузка…</p>}
      {query.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 py-3 text-sm text-destructive"
        >
          Не удалось обновить сеансы.
          <Button
            variant="outline"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Повторить
          </Button>
        </div>
      )}
      {sessions?.length === 0 && <p className="mt-3 text-sm">Активных сеансов нет.</p>}
      <ul className="divide-y">
        {sessions?.map((session) => (
          <li
            key={session.id}
            className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm"
          >
            <div className="min-w-0 flex-1 basis-60 space-y-1 wrap-anywhere">
              <p className="font-medium">
                {session.current ? 'Текущий сеанс' : 'Другой сеанс'} ·{' '}
                {session.ipAddress ?? 'Адрес неизвестен'}
              </p>
              <p className="text-muted-foreground">
                {session.userAgent ?? 'Неизвестное устройство'}
              </p>
              <p>Последняя активность · {new Date(session.lastSeenAt).toLocaleString('ru-RU')}</p>
              <p className="text-muted-foreground">
                Без активности до {new Date(session.idleExpiresAt).toLocaleString('ru-RU')} ·
                Максимум до {new Date(session.expiresAt).toLocaleString('ru-RU')}
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                revoke.reset();
                setSelected(session);
              }}
            >
              Завершить
            </Button>
          </li>
        ))}
      </ul>
      {selected && (
        <ConfirmDialog
          title={selected.current ? 'Завершить текущий сеанс?' : 'Завершить сеанс?'}
          confirmLabel="Завершить"
          destructive
          busy={revoke.isPending}
          error={revoke.error?.message}
          onDismiss={() => setSelected(undefined)}
          onConfirm={() => revoke.mutate(selected, { onSuccess: () => setSelected(undefined) })}
        >
          {selected.current
            ? 'Потребуется войти заново.'
            : (selected.userAgent ?? 'Другому устройству потребуется войти заново.')}
        </ConfirmDialog>
      )}
    </section>
  );
}
