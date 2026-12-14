import { createFileRoute } from '@tanstack/react-router';

import { ACCESS_RULES, PermissionsPage } from '@modules/auth';

import { createRouteAccessGuard } from '../-guards';

export const Route = createFileRoute('/_protected/permissions')({
  beforeLoad: createRouteAccessGuard(ACCESS_RULES.WORKSPACE),
  component: PermissionsPage,
});
