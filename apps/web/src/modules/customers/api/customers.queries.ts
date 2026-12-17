import { queryOptions } from '@tanstack/react-query';

import { isApiError } from '@api/http';

import type { CustomerSearch } from '../model/customers.types';
import type { CustomerService } from './customers.api';
import { customerKeys } from './customers.keys';

export const customerListOptions = (service: CustomerService, search: CustomerSearch) =>
  queryOptions({
    queryKey: customerKeys.list(service.scope, search),
    // Placeholder rows must keep the pagination and sort labels they were fetched with.
    queryFn: async ({ signal }) => ({ ...(await service.list(search, signal)), search }),
    networkMode: 'always',
  });

export const customerOptions = (service: CustomerService, id: string) =>
  queryOptions({
    queryKey: customerKeys.detail(service.scope, id),
    queryFn: ({ signal }) => service.get(id, signal),
    networkMode: 'always',
  });

export function canKeepCustomerData(error: Error | null) {
  return (
    !error ||
    (isApiError(error) &&
      (error.kind === 'network' || error.kind === 'timeout' || (error.status ?? 0) >= 500))
  );
}
