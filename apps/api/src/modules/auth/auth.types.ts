import type { RequestUser } from '@common/request-context';
import type { Request } from 'express';

export type AuthenticatedUser = RequestUser;

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export interface JwtAccessPayload {
  sub: string;
  login: string;
  sid: string;
  type: 'access';
}

export interface JwtRefreshPayload {
  sub: string;
  sid: string;
  type: 'refresh';
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AuthSessionResult {
  accessToken: string;
  refreshToken: string;
  user: AuthenticatedUser;
}

export interface SessionMetadata {
  userAgent?: string;
  ipAddress?: string;
}
