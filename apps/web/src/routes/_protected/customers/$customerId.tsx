import { createFileRoute } from '@tanstack/react-router';

import { CustomerDetailsPage, customerOptions } from '@modules/customers';

export const Route = createFileRoute('/_protected/customers/$customerId')({
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(customerOptions(context.customers, params.customerId));
    return CustomerDetailsPage.preload?.();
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
      key={customerId}
      service={customers}
      id={customerId}
      search={search}
      onRemoved={() => void navigate({ to: '/customers', search, replace: true })}
    />
  );
}
