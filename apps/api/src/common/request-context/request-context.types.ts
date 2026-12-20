import type { EffectiveActions } from '@modules/access/actions';
import type { User } from '@generated/prisma/client';
import type { ClsStore } from 'nestjs-cls';

export type RequestUser = Readonly<
  Pick<User, 'id' | 'login'> & {
    sessionId: string;
    idleSeconds: number;
    roles: { key: string; name: string }[];
    effectiveActions: EffectiveActions;
  }
>;

export interface RequestContext extends ClsStore {
  requestId?: string;
  method?: string;
  path?: string;
  clientIp?: string;
  userAgent?: string;
  user?: RequestUser;
  jobId?: string;
  queue?: string;
  attempt?: number;
}
