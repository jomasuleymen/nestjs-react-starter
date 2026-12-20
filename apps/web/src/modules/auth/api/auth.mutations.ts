import { authRevokeSession, type SessionDto } from '@starter/api-client';
import { mutationOptions } from '@tanstack/react-query';
import { apiClient } from '@api/http';
import { authSession } from '../model/auth.store';
import { authKeys } from './auth.queries';

const revokeKey = (scope: string) => [...authKeys.sessions(scope), 'revoke'] as const;

export const authMutations = {
  revoke: (scope: string) =>
    mutationOptions({
      mutationKey: revokeKey(scope),
      networkMode: 'always',
      mutationFn: async ({ id, current }: SessionDto) => {
        await authRevokeSession({ client: apiClient, path: { id }, throwOnError: true });
        if (current) authSession.revoked(scope);
      },
      meta: { invalidates: [authKeys.sessions(scope)] },
    }),
};
