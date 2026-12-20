import { authSessions } from '@starter/api-client';
import { queryOptions } from '@tanstack/react-query';
import { apiClient } from '@api/http';

export const authKeys = {
  sessions: (scope: string) => ['auth', scope, 'sessions'] as const,
};

export const authQueries = {
  sessions: (scope: string) =>
    queryOptions({
      queryKey: authKeys.sessions(scope),
      queryFn: async ({ signal }) =>
        (await authSessions({ client: apiClient, signal, throwOnError: true })).data,
    }),
};
