import type { ActionKey, ADMIN_ROLE } from '@starter/access';
import { CustomDecorator, SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
export const ACTION_KEY = 'action';

export function Roles(role: typeof ADMIN_ROLE): CustomDecorator<string> {
  return SetMetadata(ROLES_KEY, [role]);
}

export function RequireAction(action: ActionKey): CustomDecorator<string> {
  return SetMetadata(ACTION_KEY, action);
}
