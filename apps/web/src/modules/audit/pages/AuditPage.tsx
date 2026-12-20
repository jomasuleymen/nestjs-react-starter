import { AuditCategory, AuditOutcome } from '@starter/api-client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { canKeepQueryData, type Access } from '@api/http';
import { DateRangeFilter } from '@shared/components/DateRangeFilter';
import { PageLayout } from '@shared/components/PageLayout';
import { Pagination } from '@shared/components/Pagination';
import { QueryFeedback } from '@shared/components/QueryFeedback';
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

interface Props {
  access: Access;
  search: AuditSearch;
  onSearch: (search: AuditSearch) => void;
}

export function AuditPage({ access, search, onSearch }: Props) {
  const query = useQuery(auditQueries.list(access.key, search));
  const data = canKeepQueryData(query.error) ? query.data : undefined;
  const download = useMutation(auditMutations.exportPage(access));
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(filters),
    values: {
      action: search.action ?? '',
      actorId: search.actorId ?? '',
      entityId: search.entityId ?? '',
    },
  });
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
      description="История изменений и событий безопасности"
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
      <section className="panel overflow-hidden" aria-label="События">
        <div className="space-y-3 border-b p-4">
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Категория"
              className="field flex-1 basis-44"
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
              className="field flex-1 basis-40"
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
              className="field flex-1 basis-40"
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
          <form className="flex flex-wrap gap-2" onSubmit={submit}>
            <Input
              className="flex-1 basis-40"
              placeholder="Действие"
              aria-label="Действие"
              maxLength={128}
              {...register('action')}
            />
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
            <Button
              type="button"
              variant="ghost"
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
          </form>
          {(errors.actorId || errors.entityId) && (
            <p role="alert">Введите идентификатор в формате UUID</p>
          )}
          {download.isError && <p role="alert">Не удалось выгрузить страницу</p>}
        </div>
        <QueryFeedback query={query} />
        {data && (
          <>
            {!data.items.length && <p className="p-5 text-muted-foreground">События не найдены</p>}
            {data.items.map((item) => (
              <details key={item.id} className="border-b px-4 py-3 text-sm">
                <summary className="cursor-pointer">
                  <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1 align-middle">
                    <time className="tabular-nums text-muted-foreground" dateTime={item.createdAt}>
                      {new Date(item.createdAt).toLocaleString('ru-RU')}
                    </time>
                    <strong className="wrap-anywhere">{item.action}</strong>
                    <span>{item.actor ?? '—'}</span>
                    <span>{categories[item.category]}</span>
                    <span
                      className={
                        item.outcome === 'SUCCESS' ? 'text-muted-foreground' : 'text-destructive'
                      }
                    >
                      {outcomes[item.outcome]}
                    </span>
                  </span>
                </summary>
                <div className="mt-3 space-y-1 rounded-md bg-muted p-3 wrap-anywhere">
                  <p>Сотрудник · {item.actorId ?? '—'}</p>
                  <p>
                    Объект · {item.entityType ?? '—'} {item.entityId}
                  </p>
                  <p>Запрос · {item.requestId ?? '—'}</p>
                  {item.reason && <p>Причина · {item.reason}</p>}
                  {item.changes && <p>Изменения · {item.changes}</p>}
                </div>
              </details>
            ))}
            <Pagination
              page={search.page}
              size={search.size}
              total={data.total}
              onPage={(page) => change({ page })}
            />
          </>
        )}
      </section>
    </PageLayout>
  );
}
