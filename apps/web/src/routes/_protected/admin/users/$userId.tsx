import { noop } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { customerKeys } from '@modules/customers';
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
  const { access, auth, queryClient } = Route.useRouteContext();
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
      onChanged={() => {
        auth.revalidateAfterChange();
        // Customer rows and assignment options contain employee names and availability.
        void queryClient.resetQueries({ queryKey: customerKeys.root(access.key) });
      }}
    >
      {tab === 'access' && (
        <EmployeeAccess
          scope={access.key}
          id={userId}
          users={userKeys.root(access.key)}
          onChanged={auth.revalidateAfterChange}
        />
      )}
      {tab === 'sessions' && (
        <UserSessions scope={access.key} id={userId} onRevoked={auth.revalidateAfterChange} />
      )}
      {tab === 'history' && <UserHistory scope={access.key} id={userId} />}
    </UserDetailsPage>
  );
}
