import { createMongoAbility, subject } from '@casl/ability';
import { useAbility } from '@casl/react';
import { ACTION_KEYS, ADMIN_ROLE, ruleFor, subjectFor } from '@starter/access';
import type { AuthUserDto } from '@starter/api-client';

import type { Access, Action } from '@api/http';

function buildAbility(user: AuthUserDto) {
  return createMongoAbility(
    ACTION_KEYS.flatMap((action) => {
      const rule = ruleFor(action, user.effectiveActions[action], user.id);
      return rule ? [rule] : [];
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
    isAdmin: user.roles.some((role) => role.key === ADMIN_ROLE),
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
