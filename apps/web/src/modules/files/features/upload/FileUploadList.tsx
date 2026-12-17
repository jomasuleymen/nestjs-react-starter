import { useMutation } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { Button } from '@shared/ui/button';

import { fileMutations } from '../../api/files.mutations';
import type { FileUploadProgress } from '../../model/files.types';

// Each checksum reads a full file into memory.
const maxConcurrentUploads = 3;

interface UploadItem {
  id: string;
  file: File;
  settled: boolean;
}

const phases = {
  hashing: 'Расчёт контрольной суммы',
  requesting: 'Подготовка загрузки',
  uploading: 'Загрузка',
  completing: 'Подтверждение',
};

interface FileRowProps {
  file: File;
  id: string;
  dismiss: () => void;
  onSettled: (id: string) => void;
}

function FileRow({ file, id, dismiss, onSettled }: FileRowProps) {
  const { mutate, data, error, isPending } = useMutation(fileMutations.upload);
  const download = useMutation(fileMutations.download);
  const remove = useMutation(fileMutations.delete);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [progress, setProgress] = useState<FileUploadProgress>();
  const controller = useRef<AbortController | null>(null);
  const failure = error ?? download.error;

  useEffect(() => {
    // Strict Mode can restart the effect before the first mutation begins.
    const upload = new AbortController();
    controller.current = upload;
    const { signal } = upload;
    mutate(
      {
        file,
        signal,
        onProgress: (next) => {
          if (!signal.aborted) setProgress(next);
        },
      },
      { onSettled: () => onSettled(id) },
    );
    return () => upload.abort();
  }, [file, id, mutate, onSettled]);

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
              onConfirm={() => remove.mutate({ fileId: data.id }, { onSuccess: dismiss })}
            >
              Файл «{file.name}» будет удалён с сервера.
            </ConfirmDialog>
          )}
        </>
      )}
      {isPending && (
        <Button variant="ghost" onClick={() => controller.current?.abort()}>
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
  const [items, setItems] = useState<UploadItem[]>([]);
  const markSettled = useCallback((id: string) => {
    setItems((previous) =>
      previous.map((row) => (row.id === id ? { ...row, settled: true } : row)),
    );
  }, []);
  const active = items.filter((item) => !item.settled).slice(0, maxConcurrentUploads);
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
            settled: false,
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
          {items.map((item) => {
            const dismiss = () =>
              setItems((previous) => previous.filter((row) => row.id !== item.id));
            if (!item.settled && !active.includes(item)) {
              return (
                <li key={item.id} className="flex items-center gap-2 border-t py-3">
                  <span className="flex-1 wrap-anywhere">{item.file.name}</span>
                  <span className="text-sm text-muted-foreground">В очереди</span>
                  <Button variant="ghost" onClick={dismiss}>
                    Отменить
                  </Button>
                </li>
              );
            }
            return (
              <FileRow
                key={item.id}
                id={item.id}
                file={item.file}
                dismiss={dismiss}
                onSettled={markSettled}
              />
            );
          })}
        </ul>
      )}
    </div>
  );
}
