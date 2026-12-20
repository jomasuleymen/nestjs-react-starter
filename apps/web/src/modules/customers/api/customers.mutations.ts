import { hashKey, mutationOptions, type QueryClient } from '@tanstack/react-query';

import { isApiError } from '@api/http';
import type { Customer, CustomerInput, CustomerStatus } from '../model/customers.types';
import type { CustomerService } from './customers.api';
import { customerKeys, customerQueries } from './customers.queries';

type CustomerAction = 'save' | 'status' | 'assign' | 'remove';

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
  if (!service.access.isCurrent()) return;

  for (const { queryKey, customer } of updates) {
    client.setQueryData(queryKey, customer);
  }
}

function writeOptions(scope: string, action: CustomerAction) {
  return {
    mutationKey: customerMutationKey(scope, action),
    networkMode: 'always',
    onError: async (
      error: Error,
      _input: unknown,
      _result: unknown,
      { client }: { client: QueryClient },
    ) => {
      if (isApiError(error) && (error.status === 403 || error.status === 404)) {
        await client.resetQueries({ queryKey: customerKeys.root(scope) });
      }
    },
    meta: {
      invalidates: [
        customerKeys.lists(scope),
        customerKeys.histories(scope),
        customerKeys.assignees(scope),
      ],
    },
  } as const;
}

function evictCustomer(client: QueryClient, service: CustomerService, id: string) {
  client.removeQueries({ queryKey: customerQueries.detail(service, id).queryKey, exact: true });
  client.removeQueries({ queryKey: customerKeys.timeline(service.scope, id) });
  // Do not show an inaccessible row from a previous list while navigation refetches.
  client.removeQueries({ queryKey: customerKeys.lists(service.scope), type: 'inactive' });
  client.removeQueries({ queryKey: customerKeys.assignees(service.scope), type: 'inactive' });
}

export const customerMutations = {
  save: (service: CustomerService, id?: string) =>
    mutationOptions({
      ...writeOptions(service.scope, 'save'),
      mutationFn: (input: CustomerInput) => service.save(input, id),
      onSuccess: (customer, _variables, _result, { client }) =>
        customer ? updateDetails(client, service, [customer]) : undefined,
    }),

  changeStatus: (service: CustomerService) =>
    mutationOptions({
      ...writeOptions(service.scope, 'status'),
      mutationFn: ({ ids, status }: { ids: string[]; status: CustomerStatus }) =>
        service.changeStatus(ids, status),
      onSuccess: (customers, _variables, _result, { client }) =>
        updateDetails(client, service, customers),
    }),

  assign: (service: CustomerService, id: string) =>
    mutationOptions({
      ...writeOptions(service.scope, 'assign'),
      mutationFn: (assigneeId: string) => service.assign(id, assigneeId),
      onSuccess: (_, _assigneeId, _result, { client }) => evictCustomer(client, service, id),
    }),

  remove: (service: CustomerService) =>
    mutationOptions({
      ...writeOptions(service.scope, 'remove'),
      mutationFn: (id: string) => service.remove(id),
      onSuccess: (_, id, _result, { client }) => evictCustomer(client, service, id),
    }),
};
