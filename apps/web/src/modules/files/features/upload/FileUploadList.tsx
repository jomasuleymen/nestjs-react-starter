import { Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { Button } from '@shared/ui/button';

import { useFileDelete, useFileDownload } from '../../hooks/useFileMutations';
import { useFileUpload } from '../../hooks/useFileUpload';

const phases = {
  hashing: 'Расчёт контрольной суммы',
  requesting: 'Подготовка загрузки',
  uploading: 'Загрузка',
  completing: 'Подтверждение',
};

function FileRow({ file, dismiss }: { file: File; dismiss: () => void }) {
  const { mutate, progress, cancel, data, error, isPending } = useFileUpload();
  const download = useFileDownload();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const remove = useFileDelete({ onSuccess: dismiss });
  const failure = error ?? download.error;

  useEffect(() => {
    mutate({ file });
  }, [file, mutate]);

  return (
    <li className="flex flex-wrap items-center gap-2 border-t py-3">
      <div className="min-w-0 flex-auto basis-56">
        <p className="font-medium wrap-anywhere">{file.name}</p>
        {isPending && progress && (
          <p role="status" className="text-sm text-muted-foreground">
            {phases[progress.phase]} {progress.phase === 'uploading' && `${progress.percent}%`}
          </p>
        )}
        {failure && (
          <p role="alert" className="text-sm text-destructive wrap-anywhere">
            {failure.message}
          </p>
        )}
      </div>
      {data && (
        <>
          <Button
            variant="ghost"
            disabled={download.isPending || remove.isPending}
            onClick={() => download.mutate({ fileId: data.id })}
          >
            {download.isPending ? 'Подготовка…' : 'Скачать'}
          </Button>
          <Button
            variant="ghost"
            className="text-destructive"
            disabled={remove.isPending || download.isPending}
            onClick={() => setConfirmDelete(true)}
          >
            Удалить
          </Button>
          {confirmDelete && (
            <ConfirmDialog
              title="Удалить файл?"
              confirmLabel="Удалить"
              destructive
              busy={remove.isPending}
              error={remove.error?.message}
              onDismiss={() => {
                remove.reset();
                setConfirmDelete(false);
              }}
              onConfirm={() => remove.mutate({ fileId: data.id })}
            >
              Файл «{file.name}» будет удалён с сервера.
            </ConfirmDialog>
          )}
        </>
      )}
      {isPending && (
        <Button variant="ghost" onClick={cancel}>
          Отменить
        </Button>
      )}
      {error && (
        <Button variant="ghost" onClick={dismiss}>
          Убрать
        </Button>
      )}
    </li>
  );
}

export function FileUploadList() {
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<{ id: string; file: File }[]>([]);
  return (
    <div className="rounded-2xl border p-5">
      <input
        hidden
        type="file"
        multiple
        ref={input}
        accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp"
        onChange={(event) => {
          const added = Array.from(event.currentTarget.files ?? [], (file) => ({
            id: crypto.randomUUID(),
            file,
          }));
          setItems((previous) => [...previous, ...added]);
          event.currentTarget.value = '';
        }}
      />
      <Button onClick={() => input.current?.click()}>
        <Upload aria-hidden="true" />
        Загрузить файлы
      </Button>
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Здесь появятся файлы, загруженные на этой странице.
        </p>
      ) : (
        <ul className="mt-4">
          {items.map(({ id, file }) => (
            <FileRow
              key={id}
              file={file}
              dismiss={() => setItems((previous) => previous.filter((item) => item.id !== id))}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
