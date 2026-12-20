import { Popover as Base } from '@base-ui/react/popover';

export function Popover(props: Base.Root.Props) {
  return <Base.Root {...props} />;
}

export function PopoverTrigger(props: Base.Trigger.Props) {
  return <Base.Trigger data-slot="popover-trigger" {...props} />;
}

export function PopoverContent(props: Base.Popup.Props) {
  return (
    <Base.Portal>
      <Base.Positioner sideOffset={6} className="isolate z-50">
        <Base.Popup
          data-slot="popover-content"
          className="max-h-(--available-height) max-w-(--available-width) overflow-auto rounded-lg border bg-card p-3 text-sm text-foreground shadow-panel motion-safe:animate-in motion-safe:fade-in duration-100"
          {...props}
        />
      </Base.Positioner>
    </Base.Portal>
  );
}
