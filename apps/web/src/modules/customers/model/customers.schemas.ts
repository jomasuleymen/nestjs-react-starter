import { z } from 'zod/mini';

import { defaultSearch, pageSizes, sortFields, statuses } from './customers.constants';

export const customerSearch = z.object({
  q: z.catch(z.string().check(z.trim(), z.maxLength(100)), defaultSearch.q),
  status: z.catch(z.enum(['all', ...statuses]), defaultSearch.status),
  sort: z.catch(z.enum(sortFields), defaultSearch.sort),
  order: z.catch(z.enum(['asc', 'desc']), defaultSearch.order),
  page: z.catch(z.int().check(z.positive()), defaultSearch.page),
  size: z.catch(z.literal(pageSizes), defaultSearch.size),
});
