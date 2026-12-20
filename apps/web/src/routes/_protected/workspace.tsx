import { createFileRoute } from '@tanstack/react-router';

import { customerQueries, customerService, defaultSearch } from '@modules/customers';
import { WorkspacePage } from '@modules/workspace/pages/WorkspacePage';

import { guardPage } from './-access';
import { CustomerSummary } from './-CustomerSummary';
import { getVisibleTemplates } from './-templates';

const guard = guardPage('/workspace');

export const Route = createFileRoute('/_protected/workspace')({
  beforeLoad: async ({ context }) => {
    guard({ context });
    if (!context.access.can('customers.view') || !context.access.can('customers.statistics'))
      return { summary: null };
    const service = await customerService(context.sessionScope);
    return { summary: customerQueries.list(service, defaultSearch) };
  },
  component: WorkspaceRoute,
});

function WorkspaceRoute() {
  const { access, summary } = Route.useRouteContext();
  const templates = getVisibleTemplates(access);
  return (
    <WorkspacePage
      templates={!summary ? templates : templates.filter(({ to }) => to !== '/customers')}
    >
      {summary && <CustomerSummary options={summary} />}
    </WorkspacePage>
  );
}
