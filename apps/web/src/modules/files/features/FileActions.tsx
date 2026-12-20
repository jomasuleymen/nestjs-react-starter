import { Download, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { useBoolean } from 'usehooks-ts';

import type { Access } from '@api/http';
import { Button } from '@shared/ui/button';
import { useFileDownload } from './download/useFileDownload';
import { RemoveFileDialog } from './remove-file/RemoveFileDialog';

export function FileActions({
  access,
  fileId,
  name,
  onRemoved,
}: {
  fileId: string;
  name: string;
  access: Access;
  onRemoved?: () => void;
}) {
  const download = useFileDownload(access, fileId);
  const confirmDelete = useBoolean();
  useEffect(() => {
    if (!download.error || !access.isCurrent()) return;
    const id = toast.error('Не удалось скачать файл', {
      duration: 8000,
      action: { label: 'Повторить', onClick: download.start },
    });
    return () => {
      toast.dismiss(id);
    };
  }, [access, download.error, download.start]);

  return (
    <>
      {download.cancelled && <span role="status">Скачивание отменено</span>}
      {download.error && (
        <p
          role="alert"
          className="min-w-0 basis-full rounded-md bg-destructive/10 p-3 text-sm text-destructive wrap-anywhere"
        >
          {download.error.message}
        </p>
      )}
      {access.can('files.download') && (
        <Button
          variant="outline"
          onClick={download.isPending ? download.cancel : download.start}
          aria-label={download.isPending ? `Отменить скачивание ${name}` : `Скачать ${name}`}
        >
          <Download />
          {download.isPending ? 'Отменить скачивание' : 'Скачать'}
        </Button>
      )}
      {access.can('files.delete') && (
        <Button
          variant="ghost"
          className="text-destructive"
          disabled={download.isPending}
          aria-label={`Удалить ${name}`}
          onClick={confirmDelete.setTrue}
        >
          <Trash2 />
          Удалить
        </Button>
      )}
      {access.can('files.delete') && confirmDelete.value && (
        <RemoveFileDialog
          access={access}
          name={name}
          fileId={fileId}
          onDismiss={confirmDelete.setFalse}
          onRemoved={() => {
            confirmDelete.setFalse();
            onRemoved?.();
          }}
        />
      )}
    </>
  );
}
