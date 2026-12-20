import { usersGet, usersList, usersSessions, usersHistory } from '@starter/api-client';
import { queryOptions } from '@tanstack/react-query';
import { apiClient } from '@api/http';
import type { UserSearch } from '../model/users.search';

const userRoot = (key: string) => ['users', key] as const;
const lists = (key: string) => [...userRoot(key), 'list'] as const;
const detail = (key: string, id: string) => [...userRoot(key), 'detail', id] as const;

export const userKeys = {
  root: userRoot,
  lists,
  detail,
  list: (key: string, search: UserSearch) => [...lists(key), search] as const,
  sessions: (key: string, id: string) => [...detail(key, id), 'sessions'] as const,
  history: (key: string, id: string, page: number) =>
    [...detail(key, id), 'history', page] as const,
};

export const userQueries = {
  list: (key: string, search: UserSearch) =>
    queryOptions({
      queryKey: userKeys.list(key, search),
      queryFn: async ({ signal }) =>
        (
          await usersList({
            client: apiClient,
            query: {
              ...search,
              page: String(search.page),
              size: String(search.size),
              q: search.q || undefined,
            },
            signal,
            throwOnError: true,
          })
        ).data,
    }),
  detail: (key: string, id: string) =>
    queryOptions({
      queryKey: detail(key, id),
      queryFn: async ({ signal }) =>
        (await usersGet({ client: apiClient, path: { id }, signal, throwOnError: true })).data,
    }),
  sessions: (key: string, id: string) =>
    queryOptions({
      queryKey: userKeys.sessions(key, id),
      queryFn: async ({ signal }) =>
        (await usersSessions({ client: apiClient, path: { id }, signal, throwOnError: true })).data,
    }),
  history: (key: string, id: string, page: number) =>
    queryOptions({
      queryKey: userKeys.history(key, id, page),
      queryFn: async ({ signal }) =>
        (
          await usersHistory({
            client: apiClient,
            path: { id },
            query: { page: String(page), size: '10' },
            signal,
            throwOnError: true,
          })
        ).data,
    }),
};
