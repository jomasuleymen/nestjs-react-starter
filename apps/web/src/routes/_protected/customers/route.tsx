import { createFileRoute, stripSearchParams } from '@tanstack/react-router';

import { ACCESS_RULES } from '@modules/auth';
import { customerSearch, customerService, defaultSearch } from '@modules/customers';

import { createRouteAccessGuard } from '../../-guards';

const guard = createRouteAccessGuard(ACCESS_RULES.CUSTOMERS);

export const Route = createFileRoute('/_protected/customers')({
  beforeLoad: async ({ context }) => {
    guard({ context });
    return { customers: await customerService(context.user) };
  },
  validateSearch: customerSearch,
  search: { middlewares: [stripSearchParams(defaultSearch)] },
});
