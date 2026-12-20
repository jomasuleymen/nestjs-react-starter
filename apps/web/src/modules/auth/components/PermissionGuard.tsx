import type { ReactNode } from 'react';

import { usePermissions, type AccessRule } from '../model/auth.permissions';
import { useCurrentAccess } from '../model/auth.store';

interface PermissionGuardProps {
  access: AccessRule;
  children: ReactNode;
  fallback?: ReactNode;
}

export function PermissionGuard({ access, children, fallback = null }: PermissionGuardProps) {
  const current = useCurrentAccess();
  const can = usePermissions();
  return current && access({ can, isAdmin: current.isAdmin }) ? children : fallback;
}
