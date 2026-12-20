import { noop } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { auditQueries, auditSearch } from '@modules/audit';
import { AuditPage } from '@modules/audit/pages/AuditPage';
import { guardPage } from './-access';

export const Route = createFileRoute('/_protected/audit-logs')({
  beforeLoad: guardPage('/audit-logs'),
  validateSearch: auditSearch,
  loaderDeps: ({ search }) => auditSearch.parse(search),
  loader: ({ context, deps }) => {
    void context.queryClient.query(auditQueries.list(context.access.key, deps)).catch(noop);
  },
  component: AuditRoute,
});

function AuditRoute() {
  const { access } = Route.useRouteContext();
  const search = Route.useLoaderDeps();
  const navigate = Route.useNavigate();
  return (
    <AuditPage
      key={access.key}
      access={access}
      search={search}
      onSearch={(next, replace) => void navigate({ search: next, replace })}
    />
  );
}
