import { queryOptions } from '@tanstack/react-query';

import type { CustomerSearch } from '../model/customers.types';
import type { CustomerService } from './customers.api';
import { customerKeys } from './customers.keys';

export const customerListOptions = (service: CustomerService, search: CustomerSearch) =>
  queryOptions({
    queryKey: customerKeys.list(service.scope, search),
    queryFn: ({ signal }) => service.list(search, signal),
  });

export const customerOptions = (service: CustomerService, id: string) =>
  queryOptions({
    queryKey: customerKeys.detail(service.scope, id),
    queryFn: ({ signal }) => service.get(id, signal),
  });
