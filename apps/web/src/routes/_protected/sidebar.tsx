import { createFileRoute } from '@tanstack/react-router';

import { ACCESS_RULES } from '@modules/auth';
import { SidebarPage } from '@modules/workspace';

import { createRouteAccessGuard } from '../-guards';

export const Route = createFileRoute('/_protected/sidebar')({
  beforeLoad: createRouteAccessGuard(ACCESS_RULES.WORKSPACE),
  component: SidebarPage,
});
