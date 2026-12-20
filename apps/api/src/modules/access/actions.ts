import type { GrantLevel } from '@generated/prisma/enums';

const scoped = [
  'customers.view',
  'customers.update',
  'customers.archive',
  'customers.restore',
  'customers.statistics',
  'customers.assign',
  'customers.delete',
  'customers.history.view',
] as const;

export const ACTION_KEYS = [
  'workspace.view',
  'files.view',
  'files.upload',
  'files.download',
  'files.delete',
  'customers.create',
  ...scoped,
  'audit.view',
  'audit.export',
] as const;

export type ActionKey = (typeof ACTION_KEYS)[number];
export type EffectiveActions = Partial<Record<ActionKey, GrantLevel>>;

export function isActionKey(key: string): key is ActionKey {
  return ACTION_KEYS.some((action) => action === key);
}

export function levelsFor(action: ActionKey): GrantLevel[] {
  return scoped.some((key) => key === action) ? ['OWN', 'ALL'] : ['ALLOW'];
}

export const MANAGER_GRANTS = {
  'workspace.view': 'ALLOW',
  'files.view': 'ALLOW',
  'files.upload': 'ALLOW',
  'files.download': 'ALLOW',
  'files.delete': 'ALLOW',
  'customers.create': 'ALLOW',
  'customers.view': 'OWN',
  'customers.update': 'OWN',
  'customers.archive': 'OWN',
  'customers.restore': 'OWN',
  'customers.statistics': 'OWN',
} satisfies EffectiveActions;
