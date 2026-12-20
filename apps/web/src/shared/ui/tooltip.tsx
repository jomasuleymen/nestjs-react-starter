import { Tooltip as Base } from '@base-ui/react/tooltip';
import type { ReactElement } from 'react';

export function Tooltip({ label, children }: { label: string; children: ReactElement }) {
  return (
    <Base.Root>
      <Base.Trigger delay={400} render={children} />
      <Base.Portal>
        <Base.Positioner sideOffset={6} className="z-60">
          <Base.Popup
            role="tooltip"
            data-slot="tooltip"
            className="max-w-64 rounded-md bg-foreground px-2.5 py-1.5 text-xs text-background wrap-anywhere motion-safe:animate-in motion-safe:fade-in duration-150 ease-out"
          >
            {label}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
