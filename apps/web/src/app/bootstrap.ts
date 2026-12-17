import { setUnauthorizedHandler } from '@api/http';
import { authSession } from '@modules/auth';

import { queryClient } from './query.client';
import { router } from './router';

const noop = (): void => undefined;

export function bootstrapApp() {
  authSession.setInvalidatedHandler((reason) => {
    queryClient.clear();

    const currentLocation = router.state.location.href;
    if (router.state.location.pathname === '/login') {
      return;
    }

    void router.navigate({
      to: '/login',
      replace: true,
      search: reason === 'expired' ? { reason: 'session-expired', redirect: currentLocation } : {},
    });
  });
  setUnauthorizedHandler(authSession.expire);

  const unsubscribe = authSession.subscribeToSessionEvents();
  return () => {
    unsubscribe();
    authSession.setInvalidatedHandler(noop);
    setUnauthorizedHandler(noop);
  };
}
