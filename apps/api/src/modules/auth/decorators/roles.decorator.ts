import type { ActionKey } from '@modules/access/actions';
import { CustomDecorator, SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
export const ACTION_KEY = 'action';

export function Roles(role: 'admin'): CustomDecorator<string> {
  return SetMetadata(ROLES_KEY, [role]);
}

export function RequireAction(action: ActionKey): CustomDecorator<string> {
  return SetMetadata(ACTION_KEY, action);
}
