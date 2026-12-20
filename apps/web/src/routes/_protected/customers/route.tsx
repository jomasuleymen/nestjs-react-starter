import { createFileRoute, stripSearchParams } from '@tanstack/react-router';

import { customerSearch, customerService, defaultSearch } from '@modules/customers';

import { guardPage } from '../-access';

const guard = guardPage('/customers');

export const Route = createFileRoute('/_protected/customers')({
  beforeLoad: ({ context }) => {
    guard({ context });
    return { customers: customerService(context.sessionScope, context.access) };
  },
  validateSearch: customerSearch,
  search: { middlewares: [stripSearchParams(defaultSearch)] },
});
