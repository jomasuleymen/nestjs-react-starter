import { createFileRoute } from '@tanstack/react-router';

import { CustomersPage, customerListOptions } from '@modules/customers';

export const Route = createFileRoute('/_protected/customers/')({
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => {
    void context.queryClient.prefetchQuery(customerListOptions(context.customers, deps));
    return CustomersPage.preload?.();
  },
  component: DirectoryRoute,
});

function DirectoryRoute() {
  const { customers } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <CustomersPage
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
