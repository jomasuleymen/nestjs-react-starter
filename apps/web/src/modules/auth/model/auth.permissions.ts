import { createMongoAbility, subject } from '@casl/ability';
import { useAbility } from '@casl/react';
import { ActionKey, type AuthUserDto } from '@starter/api-client';

import type { Access, Action } from '@api/http';

const subjectFor = (action: Action) =>
  action.startsWith('customers.') ? 'Customer' : 'Application';

function buildAbility(user: AuthUserDto) {
  return createMongoAbility(
    Object.values(ActionKey).flatMap((action) => {
      const level = user.effectiveActions[action];
      if (!level) return [];
      return [
        {
          action,
          subject: subjectFor(action),
          conditions: level === 'OWN' ? { assigneeId: user.id } : undefined,
        },
      ];
    }),
  );
}

type AppAbility = ReturnType<typeof buildAbility>;

function can(ability: AppAbility) {
  return (action: Action, assigneeId?: string) =>
    ability.can(
      action,
      assigneeId === undefined ? subjectFor(action) : subject('Customer', { assigneeId }),
    );
}

export function createAccess(user: AuthUserDto, key: string, isCurrent: () => boolean) {
  const ability = buildAbility(user);
  return {
    key,
    user,
    ability,
    can: can(ability),
    isAdmin: user.roles.some((role) => role.key === 'admin'),
    isCurrent,
  };
}

export function usePermissions() {
  return can(useAbility<AppAbility>());
}

export function roleLabels(user: AuthUserDto) {
  return user.roles.map(({ name }) => name).join(', ') || 'Без ролей';
}

export type AccessRule = (access: Pick<Access, 'can' | 'isAdmin'>) => boolean;

export const ACCESS_RULES = {
  PERSONAL: () => true,
  CUSTOMERS: ({ can }) => can('customers.view') || can('customers.create'),
  CUSTOMERS_VIEW: ({ can }) => can('customers.view'),
  FILES: ({ can }) => can('files.view') || can('files.upload'),
  WORKSPACE: ({ can }) => can('workspace.view'),
  ADMIN_ONLY: ({ isAdmin }) => isAdmin,
} satisfies Record<string, AccessRule>;

export const homePage = (access: Access) =>
  ACCESS_RULES.WORKSPACE(access) ? '/workspace' : '/permissions';
