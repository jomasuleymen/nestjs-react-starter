import { noop } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { RoleFilter } from '@modules/access';
import { userQueries, userSearch } from '@modules/users';
import { UsersPage } from '@modules/users/pages/UsersPage';

export const Route = createFileRoute('/_protected/admin/users/')({
  loaderDeps: ({ search }) => userSearch.parse(search),
  loader: ({ context, deps }) => {
    void context.queryClient.query(userQueries.list(context.access.key, deps)).catch(noop);
  },
  component: UsersRoute,
});

function UsersRoute() {
  const { access } = Route.useRouteContext();
  const search = Route.useLoaderDeps();
  const navigate = Route.useNavigate();
  return (
    <UsersPage
      access={access}
      search={search}
      roleFilter={
        <RoleFilter
          scope={access.key}
          roleId={search.roleId}
          onChange={(roleId) => void navigate({ search: { ...search, roleId, page: 1 } })}
        />
      }
      onSearch={(changes, replace) =>
        void navigate({
          search: { ...search, page: 1, ...changes },
          replace,
          resetScroll: changes.page !== undefined || changes.size !== undefined,
        })
      }
      onCreated={(userId) =>
        void navigate({
          to: '/admin/users/$userId',
          params: { userId },
          search: { ...search, tab: 'profile' },
        })
      }
    />
  );
}
