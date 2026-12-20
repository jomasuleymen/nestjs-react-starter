import { redirect } from '@tanstack/react-router';

import type { Access } from '@api/http';
import { ACCESS_RULES, type AccessRule } from '@modules/auth';

// Guards and visible navigation share policy without importing icons into the initial bundle.
export const pageAccess = {
  '/admin/roles': ACCESS_RULES.ADMIN_ONLY,
  '/admin/permissions': ACCESS_RULES.ADMIN_ONLY,
  '/admin/users': ACCESS_RULES.ADMIN_ONLY,
  '/workspace': ACCESS_RULES.WORKSPACE,
  '/customers': ACCESS_RULES.CUSTOMERS,
  '/audit-logs': ({ can }) => can('audit.view'),
  '/files': ACCESS_RULES.FILES,
  '/sidebar': ACCESS_RULES.WORKSPACE,
  '/permissions': ACCESS_RULES.PERSONAL,
} satisfies Record<string, AccessRule>;

export function guardPage(to: keyof typeof pageAccess) {
  return ({ context }: { context: { access: Access } }) => {
    if (!context.access.isCurrent() || !pageAccess[to](context.access)) {
      throw redirect({ to: '/no-access', replace: true });
    }
  };
}
