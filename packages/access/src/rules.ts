import { levelsFor, type ActionKey, type GrantLevel } from './actions.js';

export function subjectFor(action: ActionKey) {
  return action.startsWith('customers.') ? 'Customer' : 'Application';
}

export function ruleFor(action: ActionKey, level: GrantLevel | undefined, userId: string) {
  if (!level || !levelsFor(action).includes(level)) return undefined;
  return {
    action,
    subject: subjectFor(action),
    conditions: level === 'OWN' ? { assigneeId: userId } : undefined,
  };
}
