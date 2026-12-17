import { redirect } from '@tanstack/react-router';

import { ACCESS_RULES, canAccess, type AccessRule, type AuthUser } from '@modules/auth';

// Guards and visible navigation share policy without importing icons into the initial bundle.
export const pageAccess = {
  '/workspace': ACCESS_RULES.WORKSPACE,
  '/customers': ACCESS_RULES.CUSTOMERS,
  '/files': ACCESS_RULES.FILES,
  '/sidebar': ACCESS_RULES.WORKSPACE,
  '/permissions': ACCESS_RULES.WORKSPACE,
} satisfies Record<string, AccessRule>;

export function guardPage(to: keyof typeof pageAccess) {
  return ({ context }: { context: { user: AuthUser } }) => {
    if (!canAccess(context.user, pageAccess[to])) {
      throw redirect({ to: '/no-access', replace: true });
    }
  };
}
