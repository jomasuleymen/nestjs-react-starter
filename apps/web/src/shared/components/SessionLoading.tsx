import { cn } from '@shared/lib/css.utils';

export function SessionLoading() {
  const login = location.pathname === '/' || location.pathname === '/login';
  return (
    <div className={cn('app-loader', login && 'login-loader')} role="status" aria-label="Загрузка">
      <div>
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}
