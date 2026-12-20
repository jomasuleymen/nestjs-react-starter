import { noop } from '@tanstack/react-query';
import { createFileRoute, redirect } from '@tanstack/react-router';

import { customerQueries } from '@modules/customers';
import { CustomerDetailsPage } from '@modules/customers/pages/CustomerDetailsPage';

export const Route = createFileRoute('/_protected/customers/$customerId')({
  beforeLoad: ({ context }) => {
    if (!context.access.can('customers.view')) throw redirect({ to: '/no-access', replace: true });
  },
  loader: ({ context, params }) => {
    void context.queryClient
      .query(customerQueries.detail(context.customers, params.customerId))
      .catch(noop);
  },
  component: ProfileRoute,
});

function ProfileRoute() {
  const { customers } = Route.useRouteContext();
  const { customerId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <CustomerDetailsPage
      key={customers.scope + '/' + customerId}
      service={customers}
      id={customerId}
      search={search}
      onReturn={() => void navigate({ to: '/customers', search, replace: true })}
    />
  );
}
