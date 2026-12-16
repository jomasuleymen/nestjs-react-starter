import { mutationOptions, type QueryClient } from '@tanstack/react-query';

import type { Customer, CustomerInput, CustomerStatus } from '../model/customers.types';
import type { CustomerService } from './customers.api';
import { customerKeys } from './customers.keys';

async function refreshCustomers(
  client: QueryClient,
  service: CustomerService,
  customers: Customer[],
) {
  for (const customer of customers) {
    const queryKey = customerKeys.detail(service.scope, customer.id);
    await client.cancelQueries({ queryKey });
    client.setQueryData(queryKey, customer);
  }
  await client.invalidateQueries({ queryKey: customerKeys.lists(service.scope) });
}

export const saveCustomerOptions = (service: CustomerService, id?: string) =>
  mutationOptions({
    mutationKey: customerKeys.mutation(service.scope, 'save'),
    mutationFn: (input: CustomerInput) => service.save(input, id),
    onSuccess: (customer, _variables, _result, { client }) =>
      refreshCustomers(client, service, [customer]),
  });

export const changeStatusOptions = (service: CustomerService) =>
  mutationOptions({
    mutationKey: customerKeys.mutation(service.scope, 'status'),
    mutationFn: ({ ids, status }: { ids: string[]; status: CustomerStatus }) =>
      service.changeStatus(ids, status),
    onSuccess: (customers, _variables, _result, { client }) =>
      refreshCustomers(client, service, customers),
  });

export const removeCustomerOptions = (service: CustomerService) =>
  mutationOptions({
    mutationKey: customerKeys.mutation(service.scope, 'remove'),
    mutationFn: (id: string) => service.remove(id),
    onSuccess: async (_, id, _result, { client }) => {
      client.removeQueries({ queryKey: customerKeys.detail(service.scope, id) });
      await client.invalidateQueries({ queryKey: customerKeys.lists(service.scope) });
    },
  });
