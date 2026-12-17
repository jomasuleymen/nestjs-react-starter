import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { isApiError } from '@api/http';
import { Button } from '@shared/ui/button';

import { fileMutations } from '../../api/files.mutations';
import { ConfirmationUnknown } from '../../api/upload.service';
import type { FileUploadProgress } from '../../model/files.types';

import { useFileDownload } from '../download/useFileDownload';
import { RemoveFileDialog } from '../remove-file/RemoveFileDialog';
import type { UploadItem, UploadResult } from './useFileUploadQueue';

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
        onError: (error) => onSettled(id, failureResult(error)),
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
        aria-label={`Отменить загрузку ${file.name}`}
        onClick={() => controller.current?.abort()}
      >
        Отменить
      </Button>
    </>
  );
}

function failureResult(error: Error): UploadResult {
  if (error instanceof ConfirmationUnknown)
    return { status: 'unconfirmed', fileId: error.fileId, message: error.message };
  if (isApiError(error) && error.kind === 'aborted') return { status: 'cancelled' };
  return { status: 'failed', message: error.message };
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
  const download = useFileDownload(fileId);
  const [confirmDelete, setConfirmDelete] = useState(false);
  return (
    <>
      {download.cancelled && <span role="status">Скачивание отменено</span>}
      {download.error && (
        <p role="alert" className="text-sm text-destructive wrap-anywhere">
          {download.error.message}
        </p>
      )}
      <Button
        variant="ghost"
        onClick={download.isPending ? download.cancel : download.start}
        aria-label={download.isPending ? `Отменить скачивание ${name}` : `Скачать ${name}`}
      >
        {download.isPending ? 'Отменить скачивание' : 'Скачать'}
      </Button>
      <Button
        variant="ghost"
        className="text-destructive"
        disabled={download.isPending}
        aria-label={`Удалить ${name}`}
        onClick={() => setConfirmDelete(true)}
      >
        Удалить
      </Button>
      {confirmDelete && (
        <RemoveFileDialog
          name={name}
          fileId={fileId}
          onDismiss={() => setConfirmDelete(false)}
          onRemoved={onDismiss}
        />
      )}
    </>
  );
}

interface FileUploadRowProps {
  item: UploadItem;
  active: boolean;
  onDismiss: () => void;
  onSettled: PendingUploadProps['onSettled'];
}

export function FileUploadRow({ item, active, onDismiss, onSettled }: FileUploadRowProps) {
  const confirm = useMutation(fileMutations.confirm);
  return (
    <li className="flex flex-wrap items-center gap-2 border-t py-3">
      <span className="min-w-0 flex-auto basis-56 font-medium wrap-anywhere">{item.name}</span>
      {item.status === 'pending' &&
        (active ? (
          <PendingUpload id={item.id} file={item.file} onSettled={onSettled} />
        ) : (
          <>
            <span className="text-sm text-muted-foreground">В очереди</span>
            <Button
              variant="ghost"
              aria-label={`Отменить загрузку ${item.name}`}
              onClick={onDismiss}
            >
              Отменить
            </Button>
          </>
        ))}
      {item.status === 'done' && (
        <FileActions fileId={item.fileId} name={item.name} onDismiss={onDismiss} />
      )}
      {item.status === 'cancelled' && <span role="status">Загрузка отменена</span>}
      {item.status === 'unconfirmed' && (
        <>
          <p role="alert" className="text-sm">
            {item.message}
          </p>
          <Button
            aria-label={`Повторить подтверждение ${item.name}`}
            disabled={confirm.isPending}
            onClick={() =>
              confirm.mutate(
                { fileId: item.fileId },
                {
                  onSuccess: (saved) => onSettled(item.id, { status: 'done', fileId: saved.id }),
                  onError: (error) => onSettled(item.id, failureResult(error)),
                },
              )
            }
          >
            {confirm.isPending ? 'Подтверждение…' : 'Повторить подтверждение'}
          </Button>
        </>
      )}
      {item.status === 'failed' && (
        <p role="alert" className="text-sm text-destructive wrap-anywhere">
          {item.message}
        </p>
      )}
      {(item.status === 'unconfirmed' ||
        item.status === 'failed' ||
        item.status === 'cancelled') && (
        <Button
          aria-label={`Убрать ${item.name}`}
          disabled={confirm.isPending}
          variant="ghost"
          onClick={onDismiss}
        >
          Убрать
        </Button>
      )}
    </li>
  );
}
