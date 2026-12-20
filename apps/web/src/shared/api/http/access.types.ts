import type { ActionKey } from '@starter/access';
import type { AuthUserDto } from '@starter/api-client';

export type Action = ActionKey;

export interface Access {
  readonly key: string;
  readonly user: AuthUserDto;
  readonly isAdmin: boolean;
  can: (action: Action, assigneeId?: string) => boolean;
  isCurrent: () => boolean;
}
