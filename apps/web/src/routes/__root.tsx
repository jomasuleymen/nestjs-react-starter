import {
  createRootRouteWithContext,
  Outlet,
  useRouter,
  type ErrorComponentProps,
} from '@tanstack/react-router';

import { isApiError } from '@api/http';
import { NotFoundPage, PublicStatusPage } from '@shared/components/PublicStatusPage';
import { SessionLoading } from '@shared/components/SessionLoading';

import type { RouterContext } from './-context';

function RouteErrorPage({ error }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <PublicStatusPage
      retry={() => void router.invalidate()}
      title="Не удалось загрузить страницу"
      subTitle={isApiError(error) ? error.message : 'Произошла непредвиденная ошибка.'}
    />
  );
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: Outlet,
  errorComponent: RouteErrorPage,
  notFoundComponent: NotFoundPage,
  pendingComponent: SessionLoading,
});
