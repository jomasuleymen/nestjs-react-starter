import { z } from 'zod';

import {
  customerLimits,
  defaultSearch,
  pageSizes,
  sortFields,
  statuses,
} from './customers.constants';

export const customerSearch = z.object({
  q: z.string().trim().max(customerLimits.search).catch(defaultSearch.q),
  status: z.enum(['all', ...statuses]).catch(defaultSearch.status),
  sort: z.enum(sortFields).catch(defaultSearch.sort),
  order: z.enum(['asc', 'desc']).catch(defaultSearch.order),
  page: z.int().positive().catch(defaultSearch.page),
  size: z.literal(pageSizes).catch(defaultSearch.size),
});
