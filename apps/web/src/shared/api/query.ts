import type { QueryKey } from '@tanstack/react-query';
import { isApiError, type ApiError } from '@api/http';

export function isTemporaryFailure(error: ApiError) {
  return error.kind === 'network' || error.kind === 'timeout' || (error.status ?? 0) >= 500;
}

export function canKeepQueryData(error: Error | null) {
  return !error || (isApiError(error) && isTemporaryFailure(error));
}

// Domains extend these registries locally. No runtime imports from the feature graph.
export interface QueryKeys {}
export interface MutationKeys {}

export type ValueOf<T> = T[keyof T];

declare module '@tanstack/react-query' {
  interface Register {
    queryKey: ValueOf<QueryKeys>;
    mutationKey: ValueOf<MutationKeys>;
    mutationMeta: { invalidates?: readonly QueryKey[] };
  }
}
