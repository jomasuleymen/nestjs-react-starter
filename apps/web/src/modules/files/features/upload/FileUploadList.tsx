import { useMutation } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { isApiError } from '@api/http';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { Button } from '@shared/ui/button';

import { fileMutations } from '../../api/files.mutations';
import type { FileUploadProgress } from '../../model/files.types';

// Each checksum reads a full file into memory.
const maxConcurrentUploads = 3;

type UploadResult =
  | { status: 'done'; fileId: string }
  | { status: 'cancelled' }
  | { status: 'failed'; message: string };

type UploadItem = { id: string; name: string } & (UploadResult | { status: 'pending'; file: File });

const phases = {
  hashing: 'Расчёт контрольной суммы',
  requesting: 'Подготовка загрузки',
  uploading: 'Загрузка',
  completing: 'Подтверждение',
};

interface PendingUploadProps {
  file: File;
  id: string;
  onSettled: (id: string, result: UploadResult) => void;
}

function PendingUpload({ file, id, onSettled }: PendingUploadProps) {
  const { mutate } = useMutation(fileMutations.upload);
  const [progress, setProgress] = useState<FileUploadProgress>();
  const controller = useRef<AbortController | null>(null);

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
      {
        onSuccess: (saved) => onSettled(id, { status: 'done', fileId: saved.id }),
        onError: (error) =>
          onSettled(
            id,
            isApiError(error) && error.kind === 'aborted'
              ? { status: 'cancelled' }
              : { status: 'failed', message: error.message },
          ),
      },
    );
    return () => upload.abort();
  }, [file, id, mutate, onSettled]);

  return (
    <>
      <span role="status" className="text-sm text-muted-foreground">
        {progress ? phases[progress.phase] : 'Подготовка'}
      </span>
      {progress?.phase === 'uploading' && (
        <progress aria-label={file.name} value={progress.percent} max={100} />
      )}
      <Button
        variant="ghost"
        disabled={progress?.phase === 'completing'}
        onClick={() => controller.current?.abort()}
      >
        Отменить
      </Button>
    </>
  );
}

function FileActions({
  fileId,
  name,
  onDismiss,
}: {
  fileId: string;
  name: string;
  onDismiss: () => void;
}) {
  const download = useMutation(fileMutations.download);
  const remove = useMutation(fileMutations.delete);
  const [confirmDelete, setConfirmDelete] = useState(false);
  return (
    <>
      {download.error && (
        <p role="alert" className="text-sm text-destructive wrap-anywhere">
          {download.error.message}
        </p>
      )}
      <Button
        variant="ghost"
        disabled={download.isPending || remove.isPending}
        onClick={() => download.mutate({ fileId })}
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
          onConfirm={() => remove.mutate({ fileId }, { onSuccess: onDismiss })}
        >
          Файл «{name}» будет удалён с сервера.
        </ConfirmDialog>
      )}
    </>
  );
}

export function FileUploadList() {
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<UploadItem[]>([]);
  const markSettled = useCallback((id: string, result: UploadResult) => {
    setItems((previous) =>
      previous.map((row) => (row.id === id ? { id, name: row.name, ...result } : row)),
    );
  }, []);
  const active = items.filter((item) => item.status === 'pending').slice(0, maxConcurrentUploads);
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
            name: file.name,
            status: 'pending' as const,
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
            return (
              <li key={item.id} className="flex flex-wrap items-center gap-2 border-t py-3">
                <span className="min-w-0 flex-auto basis-56 font-medium wrap-anywhere">
                  {item.name}
                </span>
                {item.status === 'pending' &&
                  (active.includes(item) ? (
                    <PendingUpload id={item.id} file={item.file} onSettled={markSettled} />
                  ) : (
                    <>
                      <span className="text-sm text-muted-foreground">В очереди</span>
                      <Button variant="ghost" onClick={dismiss}>
                        Отменить
                      </Button>
                    </>
                  ))}
                {item.status === 'done' && (
                  <FileActions fileId={item.fileId} name={item.name} onDismiss={dismiss} />
                )}
                {item.status === 'cancelled' && <span role="status">Загрузка отменена</span>}
                {item.status === 'failed' && (
                  <p role="alert" className="text-sm text-destructive wrap-anywhere">
                    {item.message}
                  </p>
                )}
                {(item.status === 'failed' || item.status === 'cancelled') && (
                  <Button variant="ghost" onClick={dismiss}>
                    Убрать
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
