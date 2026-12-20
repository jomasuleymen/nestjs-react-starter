import type { User } from '@generated/prisma/client';
import type { ClsStore } from 'nestjs-cls';

export type RequestUser = Readonly<Pick<User, 'id' | 'login' | 'role'> & { sessionId: string }>;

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
