import { FILE_ACCEPT, FILE_EXTENSIONS } from '@starter/file-policy';
import { CloudUpload } from 'lucide-react';
import { useImperativeHandle, useRef, type Ref } from 'react';
import { useBoolean } from 'usehooks-ts';
import type { Access } from '@api/http';
import { Button } from '@shared/ui/button';
import { cn } from '@shared/lib/css.utils';
import { fileSizeLimitLabel } from '../../model/files.constants';
import { FileUploadRow } from './FileUploadRow';
import { useFileUploadQueue } from './useFileUploadQueue';

const formats = FILE_EXTENSIONS.map((extension) => extension.slice(1).toUpperCase()).join(', ');

interface FileUploadListProps {
  access: Access;
  dismissFileRef?: Ref<(fileId: string) => void>;
}

export function FileUploadList({ access, dismissFileRef }: FileUploadListProps) {
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const { items, active, add, dismiss, markSettled } = useFileUploadQueue();
  useImperativeHandle(dismissFileRef, () => (fileId) => {
    const item = items.find((row) => 'fileId' in row && row.fileId === fileId);
    if (item) dismiss(item.id);
  });
  const { value: dragging, setTrue: startDrag, setFalse: endDrag } = useBoolean();
  return (
    <>
      <section
        className={cn(
          'flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed border-input bg-card p-5 sm:p-6',
          dragging && 'border-primary bg-accent',
        )}
        onDragOver={(event) => {
          event.preventDefault();
          if (event.dataTransfer.types.includes('Files')) startDrag();
        }}
        onDragLeave={(event) => {
          const next = event.relatedTarget;
          if (next instanceof Node && event.currentTarget.contains(next)) return;
          endDrag();
        }}
        onDrop={(event) => {
          event.preventDefault();
          endDrag();
          add(event.dataTransfer.files);
        }}
      >
        <input
          hidden
          type="file"
          multiple
          ref={input}
          accept={FILE_ACCEPT}
          onChange={(event) => {
            add(event.currentTarget.files);
            event.currentTarget.value = '';
          }}
        />
        <div>
          <h2 className="font-semibold">
            {dragging ? (
              'Отпустите файлы для загрузки'
            ) : (
              <>
                <span className="hidden sm:inline">Перетащите файлы сюда</span>
                <span className="sm:hidden">Загрузка с устройства</span>
              </>
            )}
          </h2>
          <p className="mt-1 text-sm leading-5 text-muted-foreground">
            {formats} · до {fileSizeLimitLabel} на файл
          </p>
        </div>
        <Button ref={trigger} className="max-sm:w-full" onClick={() => input.current?.click()}>
          <CloudUpload />
          Загрузить файлы
        </Button>
      </section>
      {items.length > 0 && (
        <section className="panel mt-5">
          <h2 className="flex items-center gap-2 border-b px-5 py-4 font-semibold">
            Очередь загрузки
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs tabular-nums">
              {items.length}
            </span>
          </h2>
          <p className="px-5 pt-3 text-sm text-muted-foreground">
            При уходе со страницы очередь очистится, а незавершённые загрузки отменятся. Готовые
            файлы сохранятся.
          </p>
          <ul className="divide-y">
            {items.map((item) => (
              <FileUploadRow
                key={item.id}
                access={access}
                item={item}
                active={item.status === 'pending' && active.includes(item)}
                onDismiss={() => {
                  dismiss(item.id);
                  requestAnimationFrame(() => trigger.current?.focus());
                }}
                onSettled={markSettled}
              />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
