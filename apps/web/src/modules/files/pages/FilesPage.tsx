import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { useEffect } from 'react';

import { canKeepQueryData, type Access } from '@api/http';
import { PageLayout } from '@shared/components/PageLayout';
import { Button } from '@shared/ui/button';

import { fileQueries } from '../api/files.queries';
import { FileActions } from '../features/FileActions';
import { FileUploadList } from '../features/upload/FileUploadList';
import { pageSizes, formatFileSize } from '../model/files.constants';
import type { FileSearch } from '../model/files.schemas';

interface FilesPageProps {
  access: Access;
  search: FileSearch;
  onSearch: (search: FileSearch, replace?: boolean) => void;
}

export function FilesPage(props: FilesPageProps) {
  const { access } = props;
  const canUpload = access.can('files.upload');
  return (
    <PageLayout
      title="Файлы"
      description={
        canUpload
          ? 'При уходе со страницы очередь очистится. Незавершённые загрузки отменятся, готовые файлы останутся на сервере.'
          : 'Здесь хранятся ваши загруженные файлы.'
      }
    >
      {canUpload && <FileUploadList access={access} />}
      {access.can('files.view') && <ReadyFiles {...props} />}
    </PageLayout>
  );
}

function ReadyFiles({ access, search, onSearch }: FilesPageProps) {
  const { data, error, isFetching, isPlaceholderData, refetch } = useQuery({
    ...fileQueries.list(access, search),
    placeholderData: keepPreviousData,
  });
  const visible = canKeepQueryData(error) ? data : undefined;
  const { page, size } = visible?.search ?? search;
  const lastPage = Math.max(1, Math.ceil((visible?.total ?? 0) / size));

  useEffect(() => {
    if (visible && !error && !isFetching && !isPlaceholderData && page > lastPage) {
      onSearch({ page: lastPage, size }, true);
    }
  }, [visible, error, isFetching, isPlaceholderData, page, lastPage, size, onSearch]);

  return (
    <section className="panel mt-5" aria-label="Мои файлы" aria-busy={isFetching}>
      <h2 className="border-b px-5 py-4 font-semibold">Мои файлы</h2>
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 bg-warning-surface p-4 text-sm text-warning"
        >
          {visible ? 'Не удалось обновить список. Данные могли устареть.' : error.message}
          <Button variant="outline" className="ml-auto" onClick={() => void refetch()}>
            Повторить
          </Button>
        </div>
      )}
      {!error && (!visible || page > lastPage || !visible.items.length) && (
        <p className="p-5 text-sm text-muted-foreground" role="status">
          {!visible || page > lastPage ? 'Загрузка списка…' : 'Загруженных файлов пока нет.'}
        </p>
      )}
      {visible && page <= lastPage && visible.items.length > 0 && (
        <>
          <ul className={isPlaceholderData ? 'divide-y opacity-60' : 'divide-y'}>
            {visible.items.map((file) => (
              <li key={file.id} className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm">
                <div className="flex min-w-0 flex-auto basis-56 items-center gap-3">
                  <FileText className="size-5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="font-medium wrap-anywhere">{file.originalName}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.sizeBytes)} ·{' '}
                      {new Date(file.createdAt).toLocaleString('ru-RU')}
                    </p>
                  </div>
                </div>
                {!isPlaceholderData && (
                  <FileActions access={access} fileId={file.id} name={file.originalName} />
                )}
              </li>
            ))}
          </ul>
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3 text-sm text-muted-foreground">
            <span role="status">Всего файлов — {visible.total}</span>
            <div className="flex items-center gap-3">
              <select
                className="field w-auto px-2"
                aria-label="Файлов на странице"
                value={size}
                aria-disabled={isPlaceholderData}
                onChange={(event) => {
                  const next = pageSizes.find((value) => value === Number(event.target.value));
                  if (!isPlaceholderData && next) onSearch({ page: 1, size: next });
                }}
              >
                {pageSizes.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
              <Button
                variant="outline"
                size="icon"
                aria-label="Предыдущая страница"
                aria-disabled={isPlaceholderData || page <= 1}
                onClick={() => !isPlaceholderData && page > 1 && onSearch({ page: page - 1, size })}
              >
                <ChevronLeft />
              </Button>
              <span className="tabular-nums">
                {page} / {lastPage}
              </span>
              <Button
                variant="outline"
                size="icon"
                aria-label="Следующая страница"
                aria-disabled={isPlaceholderData || page >= lastPage}
                onClick={() =>
                  !isPlaceholderData && page < lastPage && onSearch({ page: page + 1, size })
                }
              >
                <ChevronRight />
              </Button>
            </div>
          </footer>
        </>
      )}
    </section>
  );
}
