import type { ReactNode } from 'react';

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
  onConfirm: () => void;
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
  onConfirm,
  onDismiss,
}: ConfirmDialogProps) {
  return (
    <Dialog title={title} busy={busy} onDismiss={onDismiss}>
      <p className="text-sm leading-6 wrap-anywhere">{children}</p>
      {error && (
        <p className="mt-3 text-sm text-destructive wrap-anywhere" role="alert">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" disabled={busy} onClick={onDismiss}>
          {cancelLabel}
        </Button>
        <Button
          disabled={busy}
          className={destructive ? 'bg-destructive hover:bg-destructive/90' : undefined}
          onClick={onConfirm}
        >
          {busy ? 'Подождите…' : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
