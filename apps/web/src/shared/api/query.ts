import type { QueryKey } from '@tanstack/react-query';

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
