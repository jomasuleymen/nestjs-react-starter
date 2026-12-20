import { useId, useRef, type ReactNode } from 'react';

import { Input } from '@shared/ui/input';
import { Button } from '@shared/ui/button';
import { Dialog } from '@shared/ui/dialog';

interface ConfirmDialogProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  error?: string;
  allowNote?: boolean;
  onConfirm: (reason?: string) => void;
  onDismiss: () => void;
}

export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  cancelLabel = 'Отмена',
  destructive,
  busy,
  error,
  allowNote,
  onConfirm,
  onDismiss,
}: ConfirmDialogProps) {
  const noteId = useId();
  const note = useRef<HTMLInputElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  return (
    <Dialog className="w-md" initialFocus={cancel} title={title} busy={busy} onDismiss={onDismiss}>
      <p className="text-sm leading-6 text-muted-foreground wrap-anywhere">{children}</p>
      {allowNote && (
        <label htmlFor={noteId} className="mt-4 block text-sm">
          Комментарий (необязательно)
          <Input id={noteId} ref={note} disabled={busy} className="mt-1" maxLength={500} />
        </label>
      )}
      {error && (
        <p className="mt-3 text-sm text-destructive wrap-anywhere" role="alert">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button ref={cancel} variant="outline" disabled={busy} onClick={onDismiss}>
          {cancelLabel}
        </Button>
        <Button
          disabled={busy}
          variant={destructive ? 'destructive' : 'default'}
          onClick={() => onConfirm(note.current?.value.trim() || undefined)}
        >
          {busy ? 'Подождите…' : error ? 'Повторить' : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
