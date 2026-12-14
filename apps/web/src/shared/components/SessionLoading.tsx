import { LoaderCircle } from 'lucide-react';

export function SessionLoading() {
  return (
    <div
      role="status"
      className="grid min-h-dvh place-content-center justify-items-center gap-3 text-sm text-muted-foreground"
    >
      <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />
      Загрузка…
    </div>
  );
}
