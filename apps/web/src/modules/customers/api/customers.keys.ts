import type { CustomerSearch } from '../model/customers.types';

const root = (scope: string) => ['customers', scope] as const;
const lists = (scope: string) => [...root(scope), 'list'] as const;

export const customerKeys = {
  lists,
  list: (scope: string, search: CustomerSearch) => [...lists(scope), search] as const,
  detail: (scope: string, id: string) => [...root(scope), 'detail', id] as const,
  mutation: (scope: string, action: 'save' | 'status' | 'remove') =>
    [...root(scope), action] as const,
};
