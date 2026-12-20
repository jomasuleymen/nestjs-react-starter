import { toast } from 'sonner';
import { setProfileHandler, setUnauthorizedHandler } from '@api/http';
import { authSession } from '@modules/auth';

import { queryClient } from './query.client';
import { router } from './router';

const noop = (): void => undefined;

export function bootstrapApp() {
  authSession.setInvalidatedHandler((reason) => {
    queryClient.clear();
    toast.dismiss();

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
  setProfileHandler(authSession.revalidateProfile);
  authSession.setProfileChangedHandler(() => {
    queryClient.clear();
    toast.dismiss();
    void router.invalidate();
  });

  const unsubscribe = authSession.subscribeToSessionEvents();
  return () => {
    unsubscribe();
    authSession.setInvalidatedHandler(noop);
    setUnauthorizedHandler(noop);
    setProfileHandler(noop);
    authSession.setProfileChangedHandler(noop);
  };
}
