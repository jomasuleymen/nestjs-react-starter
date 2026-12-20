const adminUser = { category: 'ADMINISTRATION', entityType: 'User' } as const;

export const userEvents = {
  'user.bootstrap': adminUser,
  'users.create': adminUser,
  'users.update': adminUser,
  'users.status': adminUser,
} as const satisfies Record<`users.${string}` | 'user.bootstrap', unknown>;

export const userAccessEvents = {
  'users.roles': adminUser,
  'users.override': adminUser,
} as const satisfies Record<`users.${string}`, unknown> &
  Partial<Record<keyof typeof userEvents, never>>;
