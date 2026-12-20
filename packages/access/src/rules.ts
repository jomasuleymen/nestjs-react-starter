import type { ActionKey, GrantLevel } from './actions.js';
import { customerPolicy } from './customers.policy.js';

const policies = [customerPolicy];
const policyByAction = new Map<ActionKey, (typeof policies)[number]>();
for (const policy of policies) {
  for (const action of policy.actions) policyByAction.set(action, policy);
}

export function levelsFor(action: ActionKey): GrantLevel[] {
  return policyByAction.get(action)?.scoped.has(action) ? ['OWN', 'ALL'] : ['ALLOW'];
}

export function subjectFor(action: ActionKey) {
  return policyByAction.get(action)?.subject ?? 'Application';
}

export function ruleFor(action: ActionKey, level: GrantLevel | undefined, userId: string) {
  if (!level || !levelsFor(action).includes(level)) return undefined;
  return {
    action,
    subject: subjectFor(action),
    conditions: level === 'OWN' ? policyByAction.get(action)?.own(userId) : undefined,
  };
}
