import { noop } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { customerQueries, customerSearch } from '@modules/customers';
import { CustomersPage } from '@modules/customers/pages/CustomersPage';

export const Route = createFileRoute('/_protected/customers/')({
  // Router also carries unrecognized URL parameters. Keep those out of the cache and API.
  loaderDeps: ({ search }) => customerSearch.parse(search),
  loader: ({ context, deps }) => {
    if (!context.access.can('customers.view')) return;
    void context.queryClient.query(customerQueries.list(context.customers, deps)).catch(noop);
  },
  component: DirectoryRoute,
});

function DirectoryRoute() {
  const { customers } = Route.useRouteContext();
  const search = Route.useLoaderDeps();
  const navigate = Route.useNavigate();
  return (
    <CustomersPage
      key={customers.scope}
      service={customers}
      search={search}
      onSearch={(changes, replace) =>
        void navigate({
          search: (previous) => ({ ...previous, page: 1, ...changes }),
          resetScroll: changes.page !== undefined || changes.size !== undefined,
          replace,
        })
      }
      onCreated={(customerId) =>
        void navigate({ to: '/customers/$customerId', params: { customerId }, search })
      }
    />
  );
}
