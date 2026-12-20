import {
  usersActivationLink,
  usersChangeStatus,
  usersCreate,
  usersResetLink,
  usersRevokeSession,
  usersUpdate,
  type UsersChangeStatusData,
  type UsersCreateData,
  type UsersUpdateData,
} from '@starter/api-client';
import { mutationOptions, type QueryClient } from '@tanstack/react-query';
import { apiClient, type Access } from '@api/http';
import { userKeys, userQueries } from './users.queries';

const writeKey = (key: string, id: string, action: string) =>
  [...userKeys.detail(key, id), action] as const;
const options = { client: apiClient, throwOnError: true } as const;

// Issuance responses contain one-time links. Return them only to the active dialog.
export async function createUser(body: UsersCreateData['body']) {
  return (await usersCreate({ ...options, body })).data;
}

export async function changeAccount(
  id: string,
  action: 'activate' | 'reset' | UsersChangeStatusData['body'],
) {
  const request = { ...options, path: { id } };
  if (action === 'activate') return (await usersActivationLink(request)).data;
  if (action === 'reset') return (await usersResetLink(request)).data;
  return (await usersChangeStatus({ ...request, body: action })).data;
}

export async function refreshUsers(client: QueryClient, key: string) {
  const queryKey = userKeys.root(key);
  await client.cancelQueries({ queryKey });
  await client.invalidateQueries({ queryKey });
}

export const userMutations = {
  update: (access: Access, id: string) =>
    mutationOptions({
      mutationKey: writeKey(access.key, id, 'update'),
      mutationFn: async (body: UsersUpdateData['body']) =>
        (await usersUpdate({ ...options, path: { id }, body })).data,
      onSuccess: async (user, _input, _result, { client }) => {
        const { queryKey } = userQueries.detail(access.key, id);
        await client.cancelQueries({ queryKey, exact: true });
        if (access.isCurrent()) client.setQueryData(queryKey, user);
      },
      meta: { invalidates: [userKeys.lists(access.key), userKeys.detail(access.key, id)] },
    }),
  revoke: (key: string, id: string) =>
    mutationOptions({
      mutationKey: writeKey(key, id, 'revoke'),
      mutationFn: async ({ sessionId, reason }: { sessionId: string; reason?: string }) => {
        await usersRevokeSession({ ...options, path: { id, sessionId }, body: { reason } });
      },
      meta: { invalidates: [userKeys.detail(key, id)] },
    }),
};
