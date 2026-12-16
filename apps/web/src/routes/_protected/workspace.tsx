import { createFileRoute } from '@tanstack/react-router';

import { ACCESS_RULES } from '@modules/auth';
import { WorkspacePage } from '@modules/workspace';

import { createRouteAccessGuard } from '../-guards';
import { getVisibleTemplates } from './-templates';

export const Route = createFileRoute('/_protected/workspace')({
  beforeLoad: createRouteAccessGuard(ACCESS_RULES.WORKSPACE),
  component: WorkspaceRoute,
});

function WorkspaceRoute() {
  const { user } = Route.useRouteContext();
  return <WorkspacePage templates={getVisibleTemplates(user)} />;
}
