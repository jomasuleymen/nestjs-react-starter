import { auditActions } from './audit.actions.js';
import { customerPolicy } from './customers.policy.js';
import { fileActions } from './files.actions.js';
import { workspaceActions } from './workspace.actions.js';

export const ADMIN_ROLE = 'admin';
export type GrantLevel = 'ALLOW' | 'OWN' | 'ALL';

export const ACTION_KEYS = [
  ...workspaceActions,
  ...fileActions,
  ...customerPolicy.actions,
  ...auditActions,
] as const;

export type ActionKey = (typeof ACTION_KEYS)[number];
export type EffectiveActions = Partial<Record<ActionKey, GrantLevel>>;

const knownActions = new Set<string>(ACTION_KEYS);

export function isActionKey(key: string): key is ActionKey {
  return knownActions.has(key);
}
