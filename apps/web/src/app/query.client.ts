import { MutationCache, QueryCache, QueryClient, type QueryKey } from '@tanstack/react-query';

import { isApiError, isTemporaryFailure } from '@api/http';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: { invalidates?: readonly QueryKey[] };
  }
}

function shouldRetry(failureCount: number, error: unknown) {
  return (
    failureCount < 2 && isApiError(error) && !error.retryAfterSeconds && isTemporaryFailure(error)
  );
}

async function refreshQueries(client: QueryClient, queryKey: QueryKey) {
  // Without cancellation, an initial prefetch can finish with data from before the write.
  await client.cancelQueries({ queryKey });
  await client.invalidateQueries({ queryKey });
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError(error, query) {
      if (
        isApiError(error) &&
        (error.status === 403 || error.status === 404) &&
        query.state.data !== undefined
      ) {
        // Retain the failure and retry action, discard data no longer visible to this user.
        query.setState({ data: undefined, dataUpdatedAt: 0 });
      }
    },
  }),
  mutationCache: new MutationCache({
    // Run after the domain's onSuccess has applied its detail updates.
    onSettled: async (_, error, _variables, _result, mutation, { client }) => {
      const keys = mutation.meta?.invalidates;
      if (error || !keys?.length) return;

      await Promise.all(keys.map((key) => refreshQueries(client, key)));
    },
  }),
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: shouldRetry,
      staleTime: 30_000,
    },
    mutations: {
      networkMode: 'always',
      retry: false,
    },
  },
});
