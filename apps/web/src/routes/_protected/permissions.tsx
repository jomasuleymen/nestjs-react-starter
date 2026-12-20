import { createFileRoute } from '@tanstack/react-router';

import { PermissionsPage } from '@modules/auth/pages/PermissionsPage';

import { guardPage } from './-access';

export const Route = createFileRoute('/_protected/permissions')({
  beforeLoad: guardPage('/permissions'),
  component: PermissionsRoute,
});

function PermissionsRoute() {
  const { sessionScope } = Route.useRouteContext();
  return <PermissionsPage scope={sessionScope.key} />;
}
