const role = { category: 'ADMINISTRATION', entityType: 'Role' } as const;
const permission = { category: 'ADMINISTRATION', entityType: 'Permission' } as const;

export const accessEvents = {
  'roles.create': role,
  'roles.update': role,
  'roles.delete': role,
  'permissions.create': permission,
  'permissions.update': permission,
  'permissions.delete': permission,
} as const satisfies Record<`${'roles' | 'permissions'}.${string}`, unknown>;
