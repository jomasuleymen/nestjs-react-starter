import { createFileRoute } from '@tanstack/react-router';

import { canAccess } from '@modules/auth';
import { customerListOptions, customerService, defaultSearch } from '@modules/customers';
import { WorkspacePage } from '@modules/workspace/pages/WorkspacePage';

import { guardPage, pageAccess } from './-access';
import { CustomerSummary } from './-CustomerSummary';
import { getVisibleTemplates } from './-templates';

const guard = guardPage('/workspace');

export const Route = createFileRoute('/_protected/workspace')({
  beforeLoad: async ({ context }) => {
    guard({ context });
    if (!canAccess(context.user, pageAccess['/customers'])) return { summary: null };
    const service = await customerService(context.sessionScope);
    return { summary: customerListOptions(service, defaultSearch) };
  },
  component: WorkspaceRoute,
});

function WorkspaceRoute() {
  const { user, summary } = Route.useRouteContext();
  const templates = getVisibleTemplates(user);
  return (
    <WorkspacePage templates={templates.filter(({ to }) => to !== '/customers')}>
      {summary && <CustomerSummary options={summary} />}
    </WorkspacePage>
  );
}
