import { queryOptions } from '@tanstack/react-query';

import type { CustomerSearch } from '../model/customers.types';
import type { CustomerService } from './customers.api';

const root = (scope: string) => ['customers', scope] as const;
const lists = (scope: string) => [...root(scope), 'list'] as const;
const details = (scope: string) => [...root(scope), 'detail'] as const;

export const customerKeys = {
  root,
  lists,
  details,
  list: (scope: string, search: CustomerSearch) => [...lists(scope), search] as const,
  detail: (scope: string, id: string) => [...details(scope), id] as const,
};

export const customerQueries = {
  list: (service: CustomerService, search: CustomerSearch) =>
    queryOptions({
      queryKey: customerKeys.list(service.scope, search),
      // Placeholder rows must keep the pagination and sort labels they were fetched with.
      queryFn: async ({ signal }) => ({ ...(await service.list(search, signal)), search }),
      networkMode: 'always',
    }),

  detail: (service: CustomerService, id: string) =>
    queryOptions({
      queryKey: customerKeys.detail(service.scope, id),
      queryFn: ({ signal }) => service.get(id, signal),
      networkMode: 'always',
    }),
};
