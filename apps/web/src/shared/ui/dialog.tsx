import { Dialog as Base } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@shared/lib/css.utils';
import { Button } from './button';

interface DialogProps {
  title: string;
  children: ReactNode;
  busy?: boolean;
  onDismiss: () => void;
  initialFocus?: Base.Popup.Props['initialFocus'];
  className?: string;
  drawer?: boolean;
}

export function Dialog({
  title,
  children,
  busy,
  onDismiss,
  initialFocus,
  className,
  drawer,
}: DialogProps) {
  return (
    <Base.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) onDismiss();
      }}
    >
      <Base.Portal>
        <Base.Backdrop
          data-slot="dialog-overlay"
          className="fixed inset-0 z-40 bg-scrim motion-safe:animate-in motion-safe:fade-in duration-150 ease-out"
        />
        <Base.Popup
          data-slot="dialog"
          aria-busy={busy}
          initialFocus={initialFocus}
          className={cn(
            'fixed z-50 overflow-y-auto overscroll-contain border bg-card text-foreground shadow-panel outline-none motion-safe:animate-in motion-safe:fade-in duration-200 ease-out',
            drawer
              ? 'inset-y-0 left-0 w-80 max-w-[90vw] p-4 motion-safe:slide-in-from-left-6'
              : 'top-1/2 left-1/2 max-h-[94dvh] w-lg max-w-[calc(100%-1.5rem)] -translate-1/2 rounded-xl p-5 motion-safe:slide-in-from-bottom-2 sm:p-6',
            className,
          )}
        >
          <div className="mb-5 flex items-center justify-between gap-3">
            <Base.Title data-slot="dialog-title" className="text-xl font-semibold tracking-tight">
              {title}
            </Base.Title>
            <Base.Close
              disabled={busy}
              render={
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Закрыть"
                  className="-my-1.5 -mr-1.5 text-muted-foreground"
                />
              }
            >
              <X />
            </Base.Close>
          </div>
          {children}
        </Base.Popup>
      </Base.Portal>
    </Base.Root>
  );
}
