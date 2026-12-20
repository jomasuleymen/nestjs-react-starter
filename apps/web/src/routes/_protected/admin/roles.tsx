import { createFileRoute } from '@tanstack/react-router';
import { CatalogPage } from '@modules/access/pages/CatalogPage';
import { userKeys } from '@modules/users';
import { guardPage } from '../-access';

export const Route = createFileRoute('/_protected/admin/roles')({
  beforeLoad: guardPage('/admin/roles'),
  component: CatalogRoute,
});

function CatalogRoute() {
  const { access, auth } = Route.useRouteContext();
  return (
    <CatalogPage
      kind="roles"
      scope={access.key}
      users={userKeys.root(access.key)}
      onChanged={auth.revalidateAfterChange}
    />
  );
}
