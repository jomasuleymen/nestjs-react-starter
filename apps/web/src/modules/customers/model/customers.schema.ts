import { z } from 'zod';
import { paginationFields } from '@shared/lib/pagination';

import { customerSearchLimit, defaultSearch, sortFields, statuses } from './customers.constants';

export const customerSearch = z
  .object({
    q: z.string().trim().max(customerSearchLimit).catch(defaultSearch.q),
    status: z.enum(['all', ...statuses]).catch(defaultSearch.status),
    sort: z.enum(sortFields).catch(defaultSearch.sort),
    order: z.enum(['asc', 'desc']).catch(defaultSearch.order),
    assigneeId: z.uuid().optional().catch(undefined),
    createdFrom: z.iso.datetime().optional().catch(undefined),
    createdBefore: z.iso.datetime().optional().catch(undefined),
    ...paginationFields(defaultSearch.size),
  })
  .transform((search) => {
    const { createdFrom, createdBefore } = search;
    if (createdFrom && createdBefore && Date.parse(createdFrom) < Date.parse(createdBefore))
      return search;
    return { ...search, createdFrom: undefined, createdBefore: undefined };
  });
