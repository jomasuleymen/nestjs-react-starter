import { ACTION_KEYS } from '@starter/access';
import type { AccessDto } from '@starter/api-client';
import { actionLabels, levelLabels } from '@shared/lib/action.labels';

type Grants = AccessDto['effectiveActions'];

function Differences({ before, after }: { before: Grants; after: Grants }) {
  const changes = ACTION_KEYS.filter((key) => before[key] !== after[key]);
  if (!changes.length) return <p className="text-muted-foreground">Доступ не изменится.</p>;
  return (
    <ul className="mt-2 space-y-1">
      {changes.map((key) => {
        const previous = before[key];
        const next = after[key];
        const increase = next && (!previous || next === 'ALL');
        return (
          <li key={key} className={increase ? 'font-semibold text-warning' : undefined}>
            {actionLabels[key]} · {previous ? levelLabels[previous] : 'Нет доступа'} →{' '}
            {next ? levelLabels[next] : 'Нет доступа'}
            {increase && ' (расширение прав)'}
          </li>
        );
      })}
    </ul>
  );
}

export function ActionChanges({ result, previous }: { result: AccessDto; previous?: Grants }) {
  if (!previous && !result.expirations.length) return null;
  return (
    <section className="space-y-3 rounded-md border p-4 text-sm" aria-live="polite">
      {previous && (
        <div>
          <h3 className="font-semibold">После сохранения</h3>
          <Differences before={previous} after={result.effectiveActions} />
        </div>
      )}
      {result.expirations.map((item, index) => (
        <div key={item.expiresAt}>
          <h3 className="font-semibold">
            После {new Date(item.expiresAt).toLocaleString('ru-RU')}
          </h3>
          <Differences
            before={result.expirations[index - 1]?.effectiveActions ?? result.effectiveActions}
            after={item.effectiveActions}
          />
        </div>
      ))}
    </section>
  );
}
