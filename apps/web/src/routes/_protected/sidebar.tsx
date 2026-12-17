import { createFileRoute } from '@tanstack/react-router';

import { roleLabels } from '@modules/auth';
import { SidebarPage } from '@modules/workspace/pages/SidebarPage';

import { guardPage } from './-access';
import { getVisibleTemplates } from './-templates';

export const Route = createFileRoute('/_protected/sidebar')({
  beforeLoad: guardPage('/sidebar'),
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
