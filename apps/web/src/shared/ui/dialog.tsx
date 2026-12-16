import { X } from 'lucide-react';
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';

import { Button } from './button';

interface DialogProps {
  title: string;
  children: ReactNode;
  busy?: boolean;
  onDismiss: () => void;
}

export function Dialog({ title, children, busy, onDismiss }: DialogProps) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const modal = ref.current;
    if (!modal) return;
    modal.showModal();
    return () => modal.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onDismiss();
      }}
      className="m-auto max-h-[90dvh] w-lg max-w-[calc(100%-2rem)] overscroll-contain rounded-2xl border bg-background p-5 text-foreground shadow-xl backdrop:bg-black/40 sm:p-6"
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 id={id} className="text-xl font-semibold tracking-tight">
          {title}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          className="-my-2 -mr-2"
          disabled={busy}
          aria-label="Закрыть"
          onClick={onDismiss}
        >
          <X />
        </Button>
      </div>
      {children}
    </dialog>
  );
}
