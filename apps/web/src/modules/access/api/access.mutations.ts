import {
  accessCreateRole,
  accessUpdateRole,
  accessDeleteRole,
  accessCreatePermission,
  accessUpdatePermission,
  accessDeletePermission,
  accessSetRoles,
  accessSetOverride,
  accessPreview,
  type AccessSetRolesData,
  type AccessSetOverrideData,
  type AccessPreviewData,
  type AccessCreatePermissionData,
  type AccessCreateRoleData,
} from '@starter/api-client';
import { mutationOptions } from '@tanstack/react-query';
import { apiClient } from '@api/http';
import type { AccessEditorProps, Catalog } from '../model/access.types';
import { accessKeys } from './access.queries';

const options = { client: apiClient, throwOnError: true } as const;
const writeKey = (key: string, action: string) => [...accessKeys.root(key), action] as const;

function changes({ scope, users, onChanged }: AccessEditorProps, action: string) {
  return {
    mutationKey: writeKey(scope, action),
    onSuccess: onChanged,
    meta: { invalidates: [accessKeys.root(scope), users] },
  };
}

type GroupInput = AccessCreateRoleData['body'] | AccessCreatePermissionData['body'];

export const accessMutations = {
  preview: (key: string) =>
    mutationOptions({
      mutationKey: writeKey(key, 'preview'),
      mutationFn: async (body: AccessPreviewData['body']) =>
        (await accessPreview({ ...options, body })).data,
    }),
  setRoles: (props: AccessEditorProps, id: string) =>
    mutationOptions({
      ...changes(props, 'set-roles'),
      mutationFn: async (body: AccessSetRolesData['body']) => {
        await accessSetRoles({ ...options, path: { id }, body });
      },
    }),
  setOverride: (props: AccessEditorProps, path: AccessSetOverrideData['path']) =>
    mutationOptions({
      ...changes(props, 'override'),
      mutationFn: async (body: AccessSetOverrideData['body']) => {
        await accessSetOverride({ ...options, path, body });
      },
    }),
  save: (props: AccessEditorProps, id?: string) =>
    mutationOptions({
      ...changes(props, 'save'),
      mutationFn: async (input: GroupInput) => {
        if ('permissionIds' in input) {
          if (!id) await accessCreateRole({ ...options, body: input });
          else {
            const { name, description, permissionIds, reason } = input;
            await accessUpdateRole({
              ...options,
              path: { id },
              body: { name, description, permissionIds, reason },
            });
          }
        } else if (!id) await accessCreatePermission({ ...options, body: input });
        else {
          const { name, description, grants, reason } = input;
          await accessUpdatePermission({
            ...options,
            path: { id },
            body: { name, description, grants, reason },
          });
        }
      },
    }),
  remove: (props: AccessEditorProps, kind: Catalog, id: string) =>
    mutationOptions({
      ...changes(props, 'remove'),
      mutationFn: async (reason: string) => {
        const operation = kind === 'roles' ? accessDeleteRole : accessDeletePermission;
        await operation({ ...options, path: { id }, body: { reason } });
      },
    }),
};
