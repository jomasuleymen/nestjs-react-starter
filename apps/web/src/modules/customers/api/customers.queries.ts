import { queryOptions, type QueryClient } from '@tanstack/react-query';

import { isApiError } from '@api/http';
import type { CustomerSearch } from '../model/customers.types';
import type { CustomerService } from './customers.api';

const root = (scope: string) => ['customers', scope] as const;
const lists = (scope: string) => [...root(scope), 'list'] as const;
const details = (scope: string) => [...root(scope), 'detail'] as const;

const histories = (scope: string) => [...root(scope), 'history'] as const;
const timeline = (scope: string, id: string) => [...histories(scope), id] as const;
const assignees = (scope: string) => [...root(scope), 'assignees'] as const;

export const customerKeys = {
  root,
  lists,
  details,
  histories,
  timeline,
  assignees,
  history: (scope: string, id: string, page: number) => [...timeline(scope, id), page] as const,
  choices: (scope: string, purpose: string) => [...assignees(scope), purpose] as const,
  list: (scope: string, search: CustomerSearch) => [...lists(scope), search] as const,
  detail: (scope: string, id: string) => [...details(scope), id] as const,
};

export function clearCustomerReferences(client: QueryClient, scope: string, id: string) {
  client.removeQueries({ queryKey: customerKeys.timeline(scope, id) });
  // A denied detail prefetch can arrive while the directory is still visible.
  void client.resetQueries({ queryKey: customerKeys.lists(scope) });
  void client.resetQueries({ queryKey: customerKeys.assignees(scope) });
}

export const customerQueries = {
  list: (service: CustomerService, search: CustomerSearch) =>
    queryOptions({
      queryKey: customerKeys.list(service.scope, search),
      // Placeholder rows must keep the pagination and sort labels they were fetched with.
      queryFn: async ({ signal }) => ({ ...(await service.list(search, signal)), search }),
    }),

  history: (service: CustomerService, id: string, page: number) =>
    queryOptions({
      queryKey: customerKeys.history(service.scope, id, page),
      queryFn: ({ signal }) => service.history(id, page, signal),
    }),

  assignees: (service: CustomerService, purpose: 'filter' | 'assign') =>
    queryOptions({
      queryKey: customerKeys.choices(service.scope, purpose),
      queryFn: ({ signal }) => service.assignees(purpose, signal),
    }),

  detail: (service: CustomerService, id: string) =>
    queryOptions({
      queryKey: customerKeys.detail(service.scope, id),
      queryFn: async ({ signal, client }) => {
        try {
          return await service.get(id, signal);
        } catch (error) {
          if (isApiError(error) && (error.status === 403 || error.status === 404))
            clearCustomerReferences(client, service.scope, id);
          throw error;
        }
      },
    }),
};
