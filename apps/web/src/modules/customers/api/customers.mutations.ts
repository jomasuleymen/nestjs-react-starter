import { hashKey, mutationOptions, type QueryClient } from '@tanstack/react-query';

import type { Customer, CustomerInput, CustomerStatus } from '../model/customers.types';
import type { CustomerService } from './customers.api';
import { customerKeys, customerQueries } from './customers.queries';

type CustomerAction = 'save' | 'status' | 'remove';

const customerMutationKey = (scope: string, action: CustomerAction) =>
  [...customerKeys.root(scope), action] as const;

async function updateDetails(client: QueryClient, service: CustomerService, customers: Customer[]) {
  const updates = customers.map((customer) => ({
    queryKey: customerQueries.detail(service, customer.id).queryKey,
    customer,
  }));
  // One cache scan regardless of how many rows were selected.
  const hashes = new Set(updates.map(({ queryKey }) => hashKey(queryKey)));
  await client.cancelQueries({
    queryKey: customerKeys.details(service.scope),
    predicate: ({ queryHash }) => hashes.has(queryHash),
  });
  // Clearing the client on logout must also discard late mutation results.
  const scopeHasQueries = client.getQueryCache().find({
    queryKey: customerKeys.root(service.scope),
    exact: false,
  });
  if (!scopeHasQueries) return;

  for (const { queryKey, customer } of updates) {
    client.setQueryData(queryKey, customer);
  }
}

function writeOptions(scope: string, action: CustomerAction) {
  return {
    mutationKey: customerMutationKey(scope, action),
    networkMode: 'always',
    meta: { invalidates: [customerKeys.lists(scope)] },
  } as const;
}

export const customerMutations = {
  save: (service: CustomerService, id?: string) =>
    mutationOptions({
      ...writeOptions(service.scope, 'save'),
      mutationFn: (input: CustomerInput) => service.save(input, id),
      onSuccess: (customer, _variables, _result, { client }) =>
        updateDetails(client, service, [customer]),
    }),

  changeStatus: (service: CustomerService) =>
    mutationOptions({
      ...writeOptions(service.scope, 'status'),
      mutationFn: ({ ids, status }: { ids: string[]; status: CustomerStatus }) =>
        service.changeStatus(ids, status),
      onSuccess: (customers, _variables, _result, { client }) =>
        updateDetails(client, service, customers),
    }),

  remove: (service: CustomerService) =>
    mutationOptions({
      ...writeOptions(service.scope, 'remove'),
      mutationFn: (id: string) => service.remove(id),
      onSuccess: (_, id, _result, { client }) => {
        client.removeQueries({
          queryKey: customerQueries.detail(service, id).queryKey,
          exact: true,
        });
      },
    }),
};
