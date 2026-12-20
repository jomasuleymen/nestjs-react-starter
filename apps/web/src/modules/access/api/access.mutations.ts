import { accessSetRoles, type AccessSetRolesData } from '@starter/api-client';
import { mutationOptions, type QueryKey } from '@tanstack/react-query';
import { apiClient } from '@api/http';
import { accessKeys } from './access.queries';

const writeKey = (key: string, action: string) => [...accessKeys.root(key), action] as const;

export const accessMutations = {
  setRoles: (key: string, id: string, users: QueryKey) =>
    mutationOptions({
      mutationKey: writeKey(key, 'set-roles'),
      mutationFn: async (body: AccessSetRolesData['body']) => {
        await accessSetRoles({ client: apiClient, path: { id }, body, throwOnError: true });
      },
      meta: { invalidates: [accessKeys.employee(key, id), users] },
    }),
};
