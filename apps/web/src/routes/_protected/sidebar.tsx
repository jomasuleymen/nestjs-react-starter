import { createFileRoute } from '@tanstack/react-router';

import { ACCESS_RULES, roleLabels } from '@modules/auth';
import { SidebarPage } from '@modules/workspace';

import { createRouteAccessGuard } from '../-guards';
import { getVisibleTemplates } from './-templates';

export const Route = createFileRoute('/_protected/sidebar')({
  beforeLoad: createRouteAccessGuard(ACCESS_RULES.WORKSPACE),
  component: SidebarRoute,
});

function SidebarRoute() {
  const { user } = Route.useRouteContext();
  return (
    <SidebarPage
      templates={getVisibleTemplates(user)}
      login={user.login}
      roleLabel={roleLabels[user.role]}
    />
  );
}
