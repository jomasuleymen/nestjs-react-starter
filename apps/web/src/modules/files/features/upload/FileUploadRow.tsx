import { useMutation } from '@tanstack/react-query';
import { Check, FileText } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { isApiError, type Access } from '@api/http';
import { Button } from '@shared/ui/button';

import { fileMutations } from '../../api/files.mutations';
import { ConfirmationUnknown } from '../../api/upload.service';
import type { FileUploadProgress } from '../../model/files.types';

import { FileActions } from '../FileActions';
import type { UploadItem, UploadResult } from './useFileUploadQueue';

const phases = {
  hashing: 'Расчёт контрольной суммы',
  requesting: 'Подготовка загрузки',
  uploading: 'Загрузка',
  completing: 'Подтверждение',
};

interface PendingUploadProps {
  access: Access;
  file: File;
  id: string;
  onSettled: (id: string, result: UploadResult) => void;
}

function PendingUpload({ access, file, id, onSettled }: PendingUploadProps) {
  const { mutate } = useMutation(fileMutations.upload(access));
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
        <progress
          className="h-2 w-32 max-w-full accent-primary"
          aria-label={file.name}
          value={progress.percent}
          max={100}
        />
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

interface FileUploadRowProps {
  access: Access;
  item: UploadItem;
  active: boolean;
  onDismiss: () => void;
  onSettled: PendingUploadProps['onSettled'];
}

export function FileUploadRow({ access, item, active, onDismiss, onSettled }: FileUploadRowProps) {
  const confirm = useMutation(fileMutations.confirm(access));
  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm">
      <div className="flex min-w-0 flex-auto basis-56 items-center gap-3 font-medium">
        <FileText className="size-5 shrink-0 text-muted-foreground" />
        <span className="min-w-0 wrap-anywhere">{item.name}</span>
      </div>
      {item.status === 'pending' &&
        (active ? (
          <PendingUpload access={access} id={item.id} file={item.file} onSettled={onSettled} />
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
        <>
          <span className="flex items-center gap-1 text-sm text-primary" role="status">
            <Check className="size-4" />
            Загружен
          </span>
          {!access.can('files.view') && (
            <FileActions
              access={access}
              fileId={item.fileId}
              name={item.name}
              onRemoved={onDismiss}
            />
          )}
        </>
      )}
      {item.status === 'cancelled' && (
        <span className="text-muted-foreground" role="status">
          Загрузка отменена
        </span>
      )}
      {item.status === 'unconfirmed' && (
        <>
          <p
            role="alert"
            className="basis-full rounded-md bg-warning-surface p-3 text-sm text-warning"
          >
            {item.message}
          </p>
          <Button
            className="max-w-full whitespace-normal"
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
        <p
          role="alert"
          className="min-w-0 basis-full rounded-md bg-destructive/10 p-3 text-sm text-destructive wrap-anywhere"
        >
          {item.message}
        </p>
      )}
      {item.status !== 'pending' && (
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
