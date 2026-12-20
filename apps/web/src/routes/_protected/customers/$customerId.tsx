import { createFileRoute } from '@tanstack/react-router';

import { customerQueries } from '@modules/customers';
import { CustomerDetailsPage } from '@modules/customers/pages/CustomerDetailsPage';

export const Route = createFileRoute('/_protected/customers/$customerId')({
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(
      customerQueries.detail(context.customers, params.customerId),
    );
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
      onRemoved={() => void navigate({ to: '/customers', search, replace: true })}
    />
  );
}
