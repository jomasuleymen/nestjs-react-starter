import { AuditCategory, AuditOutcome } from '@starter/api-client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ChevronRight, Download } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { canKeepQueryData, type Access } from '@api/http';
import { usePageBounds } from '@shared/hooks/usePageBounds';
import { DateRangeFilter } from '@shared/components/DateRangeFilter';
import { PageLayout } from '@shared/components/PageLayout';
import { PageSizeSelect, Pagination } from '@shared/components/Pagination';
import { QueryFeedback } from '@shared/components/QueryFeedback';
import { eventLabel, eventLabels, changeSummary } from '@shared/lib/event.labels';
import { Button } from '@shared/ui/button';
import { Input } from '@shared/ui/input';
import { auditMutations } from '../api/audit.mutations';
import { auditQueries } from '../api/audit.queries';
import type { AuditSearch } from '../model/audit.search';

const categories = { SECURITY: 'Безопасность', BUSINESS: 'Операции', ADMINISTRATION: 'Управление' };
const outcomes = { SUCCESS: 'Успешно', DENIED: 'Отказано', FAILURE: 'Ошибка' };
const entities = {
  User: 'Сотрудник',
  Customer: 'Клиент',
  Permission: 'Разрешение',
  Role: 'Роль',
  File: 'Файл',
};
const id = z.union([z.literal(''), z.uuid()]);
const filters = z.object({ action: z.string().trim().max(128), actorId: id, entityId: id });

function AuditChanges({ changes }: { changes: string }) {
  const summary = changeSummary(changes);
  if (!summary || summary === changes) return <p>Изменения · {changes}</p>;
  return (
    <>
      <p>Изменения · {summary}</p>
      <details>
        <summary className="cursor-pointer py-2 font-medium text-primary">Исходные данные</summary>
        <code>{changes}</code>
      </details>
    </>
  );
}

interface Props {
  access: Access;
  search: AuditSearch;
  onSearch: (search: AuditSearch, replace?: boolean) => void;
}

export function AuditPage({ access, search, onSearch }: Props) {
  const query = useQuery(auditQueries.list(access.key, search));
  const { outOfBounds } = usePageBounds(search, query, (page) =>
    onSearch({ ...search, page }, true),
  );
  const data = !outOfBounds && canKeepQueryData(query.error) ? query.data : undefined;
  const download = useMutation(auditMutations.exportPage(access));
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(filters),
    values: {
      action: search.action ?? '',
      actorId: search.actorId ?? '',
      entityId: search.entityId ?? '',
    },
  });
  const advancedCount = [search.action, search.actorId, search.entityId].filter(Boolean).length;
  const filtered =
    isDirty ||
    advancedCount > 0 ||
    search.category ||
    search.outcome ||
    search.entityType ||
    search.createdFrom;
  const change = (fields: Partial<AuditSearch>) => onSearch({ ...search, page: 1, ...fields });
  const submit = handleSubmit(({ action, actorId, entityId }) =>
    change({
      action: action || undefined,
      actorId: actorId || undefined,
      entityId: entityId || undefined,
    }),
  );
  return (
    <PageLayout
      title="Журнал событий"
      actions={
        access.can('audit.export') && (
          <Button
            variant="outline"
            disabled={!data?.items.length || download.isPending}
            onClick={() => download.mutate(search)}
          >
            <Download />
            Экспорт страницы
          </Button>
        )
      }
    >
      <section className="panel @container/log overflow-clip" aria-label="События">
        <div className="space-y-2 border-b p-3 sm:p-4">
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Категория"
              className="field h-10 flex-1 basis-40 max-sm:h-11"
              value={search.category ?? ''}
              onChange={(e) =>
                change({
                  category: Object.values(AuditCategory).find((key) => key === e.target.value),
                })
              }
            >
              <option value="">Все категории</option>
              {Object.values(AuditCategory).map((key) => (
                <option key={key} value={key}>
                  {categories[key]}
                </option>
              ))}
            </select>
            <select
              aria-label="Результат"
              className="field h-10 flex-1 basis-40 max-sm:h-11"
              value={search.outcome ?? ''}
              onChange={(e) =>
                change({
                  outcome: Object.values(AuditOutcome).find((key) => key === e.target.value),
                })
              }
            >
              <option value="">Все результаты</option>
              {Object.values(AuditOutcome).map((key) => (
                <option key={key} value={key}>
                  {outcomes[key]}
                </option>
              ))}
            </select>
            <select
              aria-label="Объект"
              className="field h-10 flex-1 basis-40 max-sm:h-11"
              value={search.entityType ?? ''}
              onChange={(e) =>
                change({
                  entityType: (Object.keys(entities) as (keyof typeof entities)[]).find(
                    (key) => key === e.target.value,
                  ),
                })
              }
            >
              <option value="">Все объекты</option>
              {Object.entries(entities).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <DateRangeFilter title="Дата события" search={search} onSearch={change} />
          </div>
          <div className="relative">
            <details className="group" open={advancedCount > 0}>
              <summary className="flex min-h-11 w-fit max-w-[calc(100%-5.5rem)] cursor-pointer list-none items-center gap-1 text-sm font-medium hover:text-primary">
                <ChevronRight className="size-4 shrink-0 group-open:rotate-90" />
                Действие и ID{advancedCount > 0 && ` (${advancedCount})`}
              </summary>
              <form className="flex flex-wrap gap-2 py-2" onSubmit={submit}>
                <Input
                  className="flex-1 basis-40"
                  placeholder="Код действия"
                  list="audit-actions"
                  aria-label="Действие"
                  maxLength={128}
                  {...register('action')}
                />
                <datalist id="audit-actions">
                  {Object.entries(eventLabels).map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </datalist>
                <Input
                  className="flex-1 basis-44"
                  placeholder="ID сотрудника"
                  aria-label="ID сотрудника"
                  aria-invalid={!!errors.actorId}
                  {...register('actorId')}
                />
                <Input
                  className="flex-1 basis-44"
                  placeholder="ID объекта"
                  aria-label="ID объекта"
                  aria-invalid={!!errors.entityId}
                  {...register('entityId')}
                />
                <Button type="submit">Найти</Button>
                {(errors.actorId || errors.entityId) && (
                  <p className="basis-full text-sm text-destructive" role="alert">
                    Введите идентификатор в формате UUID
                  </p>
                )}
              </form>
            </details>
            {filtered && (
              <Button
                type="button"
                variant="ghost"
                className="absolute top-0 right-0 px-2 text-primary"
                onClick={() => {
                  reset({ action: '', actorId: '', entityId: '' });
                  onSearch({
                    page: 1,
                    size: search.size,
                    createdFrom: undefined,
                    createdBefore: undefined,
                  });
                }}
              >
                Сбросить
              </Button>
            )}
          </div>
          {download.isError && <p role="alert">Не удалось выгрузить страницу</p>}
        </div>
        <QueryFeedback query={query} />
        {data && (
          <>
            {!data.items.length && <p className="p-5 text-muted-foreground">События не найдены</p>}
            {data.items.map((item) => (
              <details key={item.id} className="group border-b px-4 text-sm">
                <summary className="flex cursor-pointer list-none items-center gap-3 py-3 hover:text-primary">
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground group-open:rotate-90" />
                  <span className="grid min-w-0 flex-1 items-center gap-x-3 gap-y-1 wrap-anywhere @3xl/log:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_11rem_6rem]">
                    <span>
                      <span className="block font-semibold">{eventLabel(item.action)}</span>
                      <span className="text-xs text-muted-foreground">
                        {categories[item.category]}
                      </span>
                    </span>
                    <span>{item.actor ?? '—'}</span>
                    <time
                      className="text-xs tabular-nums text-muted-foreground"
                      dateTime={item.createdAt}
                    >
                      {new Date(item.createdAt).toLocaleString('ru-RU')}
                    </time>
                    <span
                      className={
                        item.outcome === 'SUCCESS' ? 'text-success' : 'font-medium text-destructive'
                      }
                    >
                      {outcomes[item.outcome]}
                    </span>
                  </span>
                </summary>
                <div className="mb-3 space-y-1 rounded-md bg-muted p-3 wrap-anywhere">
                  <p>Код действия · {item.action}</p>
                  <p>Сотрудник · {item.actorId ?? '—'}</p>
                  <p>
                    Объект ·{' '}
                    {item.entityType && Object.hasOwn(entities, item.entityType)
                      ? entities[item.entityType as keyof typeof entities]
                      : (item.entityType ?? '—')}{' '}
                    {item.entityId}
                  </p>
                  <p>Запрос · {item.requestId ?? '—'}</p>
                  {item.reason && <p>Причина · {item.reason}</p>}
                  {item.changes && <AuditChanges changes={item.changes} />}
                </div>
              </details>
            ))}
            <Pagination
              page={search.page}
              size={search.size}
              total={data.total}
              pageSizeControl={
                <PageSizeSelect
                  label="Событий на странице"
                  size={search.size}
                  onChange={(size) => change({ size })}
                />
              }
              onPage={(page) => change({ page })}
            />
          </>
        )}
      </section>
    </PageLayout>
  );
}
