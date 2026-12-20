import { noop } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { EmployeeAccess } from '@modules/access';
import {
  tabSearch,
  userSearch,
  userKeys,
  userQueries,
  UserHistory,
  UserSessions,
} from '@modules/users';
import { UserDetailsPage } from '@modules/users/pages/UserDetailsPage';

export const Route = createFileRoute('/_protected/admin/users/$userId')({
  validateSearch: tabSearch,
  loader: ({ context, params }) => {
    void context.queryClient
      .query(userQueries.detail(context.access.key, params.userId))
      .catch(noop);
  },
  component: UserDetailsRoute,
});

function UserDetailsRoute() {
  const { access, auth } = Route.useRouteContext();
  const { userId } = Route.useParams();
  const search = Route.useSearch();
  const { tab } = search;
  return (
    <UserDetailsPage
      key={userId}
      id={userId}
      access={access}
      search={userSearch.parse(search)}
      tab={tab}
      onChanged={auth.revalidateProfile}
    >
      {tab === 'access' && (
        <EmployeeAccess
          scope={access.key}
          id={userId}
          users={userKeys.root(access.key)}
          onChanged={auth.revalidateProfile}
        />
      )}
      {tab === 'sessions' && (
        <UserSessions scope={access.key} id={userId} onRevoked={auth.revalidateProfile} />
      )}
      {tab === 'history' && <UserHistory scope={access.key} id={userId} />}
    </UserDetailsPage>
  );
}
