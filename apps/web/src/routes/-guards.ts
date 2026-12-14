import type { AuthUserDto } from '@starter/api-client';
import { redirect } from '@tanstack/react-router';

import { canAccess, type AccessRule } from '@modules/auth';

export const createRouteAccessGuard =
  (rule: AccessRule) =>
  ({ context }: { context: { user: AuthUserDto } }): void => {
    if (!canAccess(context.user, rule)) {
      throw redirect({ to: '/no-access', replace: true });
    }
  };

export const sanitizeInternalRedirect = (value: string | undefined): string | undefined => {
  if (value === undefined || !value.startsWith('/') || value.startsWith('//')) {
    return undefined;
  }

  try {
    const url = new URL(value, window.location.origin);
    return url.origin === window.location.origin && !url.pathname.startsWith('//')
      ? `${url.pathname}${url.search}${url.hash}`
      : undefined;
  } catch {
    return undefined;
  }
};
