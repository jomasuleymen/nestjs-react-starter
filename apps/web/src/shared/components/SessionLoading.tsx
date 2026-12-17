import { Layers } from 'lucide-react';

export function SessionLoading() {
  return (
    <div role="status" className="app-loader">
      <Layers aria-hidden="true" />
      Starter
      <span className="loader-track" aria-hidden="true" />
      <span className="loader-label">Загрузка…</span>
    </div>
  );
}
