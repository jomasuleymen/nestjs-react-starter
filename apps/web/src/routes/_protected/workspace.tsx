import { createFileRoute } from '@tanstack/react-router';

import { WorkspacePage } from '@modules/workspace/pages/WorkspacePage';

import { guardPage } from './-access';
import { getVisibleTemplates } from './-templates';

export const Route = createFileRoute('/_protected/workspace')({
  beforeLoad: guardPage('/workspace'),
  component: WorkspaceRoute,
});

function WorkspaceRoute() {
  const { user } = Route.useRouteContext();
  return <WorkspacePage templates={getVisibleTemplates(user)} />;
}
