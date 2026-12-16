import { UserRole, type AuthUserDto } from '@starter/api-client';

export const PERMISSIONS = {
  CUSTOMERS_VIEW: 'customers:view',
  FILES_VIEW: 'files:view',
  WORKSPACE_VIEW: 'workspace:view',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export interface AccessRule {
  permissions?: readonly Permission[];
  roles?: readonly UserRole[];
}

export const roleLabels = {
  [UserRole.ADMIN]: 'Администратор',
  [UserRole.USER]: 'Пользователь',
} satisfies Record<UserRole, string>;

export const rolePermissions: Record<UserRole, readonly Permission[]> = {
  [UserRole.ADMIN]: [
    PERMISSIONS.WORKSPACE_VIEW,
    PERMISSIONS.FILES_VIEW,
    PERMISSIONS.CUSTOMERS_VIEW,
  ],
  [UserRole.USER]: [PERMISSIONS.WORKSPACE_VIEW, PERMISSIONS.FILES_VIEW, PERMISSIONS.CUSTOMERS_VIEW],
};

export const ACCESS_RULES = {
  CUSTOMERS: { permissions: [PERMISSIONS.CUSTOMERS_VIEW] },
  FILES: { permissions: [PERMISSIONS.FILES_VIEW] },
  WORKSPACE: { permissions: [PERMISSIONS.WORKSPACE_VIEW] },
  ADMIN_ONLY: { roles: [UserRole.ADMIN] },
} as const satisfies Record<string, AccessRule>;

export function canAccess({ role }: AuthUserDto, rule: AccessRule): boolean {
  const permissions = rolePermissions[role];
  return (
    Array.isArray(permissions) &&
    (rule.roles === undefined || rule.roles.includes(role)) &&
    (rule.permissions === undefined || rule.permissions.every((item) => permissions.includes(item)))
  );
}
