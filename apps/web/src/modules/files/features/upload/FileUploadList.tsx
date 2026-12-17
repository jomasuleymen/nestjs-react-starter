import { Upload } from 'lucide-react';
import { useRef } from 'react';

import { Button } from '@shared/ui/button';

import { FileUploadRow } from './FileUploadRow';
import { useFileUploadQueue } from './useFileUploadQueue';

export function FileUploadList() {
  const input = useRef<HTMLInputElement>(null);
  const { items, active, add, dismiss, markSettled } = useFileUploadQueue();
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <div className="rounded-2xl border p-5">
      <input
        hidden
        type="file"
        multiple
        ref={input}
        accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp"
        onChange={(event) => {
          add(event.currentTarget.files);
          event.currentTarget.value = '';
        }}
      />
      <Button ref={trigger} onClick={() => input.current?.click()}>
        <Upload aria-hidden="true" />
        Загрузить файлы
      </Button>
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Здесь появятся файлы, загруженные на этой странице.
        </p>
      ) : (
        <ul className="mt-4">
          {items.map((item) => (
            <FileUploadRow
              key={item.id}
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
      )}
    </div>
  );
}
