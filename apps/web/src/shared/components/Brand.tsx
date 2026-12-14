import { Layers } from 'lucide-react';

export function Brand() {
  return (
    <span className="inline-flex items-center gap-2.5 text-xl font-semibold tracking-tight">
      <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
        <Layers className="size-5" aria-hidden="true" />
      </span>
      Starter
    </span>
  );
}
