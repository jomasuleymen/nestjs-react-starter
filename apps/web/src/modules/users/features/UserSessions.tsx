import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { canKeepQueryData } from '@api/http';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { QueryFeedback } from '@shared/components/QueryFeedback';
import { Button } from '@shared/ui/button';
import { userQueries } from '../api/users.queries';
import { userMutations } from '../api/users.mutations';

export function UserSessions({
  scope,
  id,
  onRevoked,
}: {
  scope: string;
  id: string;
  onRevoked: () => void;
}) {
  const query = useQuery(userQueries.sessions(scope, id));
  const revoke = useMutation(userMutations.revoke(scope, id));
  const [selected, setSelected] = useState<string>();
  const sessions = canKeepQueryData(query.error) ? query.data : undefined;
  return (
    <section className="panel p-5">
      <h2 className="mb-2 font-semibold">Активные сеансы</h2>
      <QueryFeedback query={query} />
      {!sessions?.length && sessions && (
        <p className="text-sm text-muted-foreground">Активных сеансов нет.</p>
      )}
      {sessions?.map((item) => (
        <div
          className="flex flex-wrap items-center justify-between gap-4 border-t py-4 text-sm"
          key={item.id}
        >
          <div className="min-w-0 flex-1 basis-60 space-y-1 wrap-anywhere">
            <p>
              {item.current && 'Текущий сеанс · '}
              {item.userAgent || 'Неизвестное устройство'}
            </p>
            <p className="text-muted-foreground">
              {item.ipAddress || 'Адрес неизвестен'} · Последняя активность{' '}
              {new Date(item.lastSeenAt).toLocaleString('ru-RU')}
            </p>
            <p className="text-muted-foreground">
              Без активности до {new Date(item.idleExpiresAt).toLocaleString('ru-RU')} · Максимум до{' '}
              {new Date(item.expiresAt).toLocaleString('ru-RU')}
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              revoke.reset();
              setSelected(item.id);
            }}
          >
            Завершить
          </Button>
        </div>
      ))}
      {selected && (
        <ConfirmDialog
          title="Завершить сеанс?"
          confirmLabel="Завершить"
          destructive
          busy={revoke.isPending}
          error={revoke.error?.message}
          onDismiss={() => setSelected(undefined)}
          allowNote
          onConfirm={(reason) =>
            revoke.mutate(
              { sessionId: selected, reason },
              {
                onSuccess: () => {
                  setSelected(undefined);
                  onRevoked();
                },
              },
            )
          }
        >
          Сотруднику потребуется заново войти на этом устройстве.
        </ConfirmDialog>
      )}
    </section>
  );
}
