import {
  accessListActions,
  accessListPermissions,
  accessListRoles,
  accessGetAccess,
} from '@starter/api-client';
import { queryOptions } from '@tanstack/react-query';
import { apiClient } from '@api/http';

const root = (key: string) => ['access', key] as const;
export const accessKeys = {
  root,
  permissions: (key: string) => [...root(key), 'permissions'] as const,
  actions: (key: string) => [...root(key), 'actions'] as const,
  roles: (key: string) => [...root(key), 'roles'] as const,
  employee: (key: string, id: string) => [...root(key), 'employee', id] as const,
};

export const accessQueries = {
  permissions: (key: string) =>
    queryOptions({
      queryKey: accessKeys.permissions(key),
      queryFn: async ({ signal }) =>
        (await accessListPermissions({ client: apiClient, signal, throwOnError: true })).data,
    }),
  actions: (key: string) =>
    queryOptions({
      queryKey: accessKeys.actions(key),
      queryFn: async ({ signal }) =>
        (await accessListActions({ client: apiClient, signal, throwOnError: true })).data,
    }),
  roles: (key: string) =>
    queryOptions({
      queryKey: accessKeys.roles(key),
      queryFn: async ({ signal }) =>
        (await accessListRoles({ client: apiClient, signal, throwOnError: true })).data,
    }),
  employee: (key: string, id: string) =>
    queryOptions({
      queryKey: accessKeys.employee(key, id),
      queryFn: async ({ signal }) =>
        (await accessGetAccess({ client: apiClient, path: { id }, signal, throwOnError: true }))
          .data,
    }),
};
