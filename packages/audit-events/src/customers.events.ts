const customer = { category: 'BUSINESS', entityType: 'Customer' } as const;

export const customerEvents = {
  'customers.create': customer,
  'customers.update': customer,
  'customers.archive': customer,
  'customers.restore': customer,
  'customers.assign': customer,
  'customers.delete': customer,
} as const satisfies Record<`customers.${string}`, unknown>;
