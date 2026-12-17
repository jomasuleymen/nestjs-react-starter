import type { ValueOf } from '@shared/api/query';

import type { CustomerSearch } from '../model/customers.types';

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

export type CustomerAction = 'save' | 'status' | 'remove';

export const customerMutationKey = (scope: string, action: CustomerAction) =>
  [...root(scope), action] as const;

declare module '@shared/api/query' {
  interface QueryKeys {
    customers: ReturnType<ValueOf<typeof customerKeys>>;
  }

  interface MutationKeys {
    customers: ReturnType<typeof customerMutationKey>;
  }
}
