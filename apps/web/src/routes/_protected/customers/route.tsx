import { createFileRoute, stripSearchParams } from '@tanstack/react-router';

import { customerSearch, customerService, defaultSearch } from '@modules/customers';

import { guardPage } from '../-access';

const guard = guardPage('/customers');

export const Route = createFileRoute('/_protected/customers')({
  beforeLoad: async ({ context }) => {
    guard({ context });
    return { customers: await customerService(context.sessionScope) };
  },
  validateSearch: customerSearch,
  search: { middlewares: [stripSearchParams(defaultSearch)] },
});
