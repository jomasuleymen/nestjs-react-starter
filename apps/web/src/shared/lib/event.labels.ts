import type { AuditEventKey } from '@starter/audit-events';

import { accessEventLabels } from './labels/access.labels';
import { auditEventLabels } from './labels/audit.labels';
import { authEventLabels } from './labels/auth.labels';
import { customerChangeLabels, customerEventLabels } from './labels/customers.labels';
import { fileEventLabels } from './labels/files.labels';
import { userAccessEventLabels, userChangeLabels, userEventLabels } from './labels/users.labels';

export const eventLabels = {
  ...userEventLabels,
  ...authEventLabels,
  ...userAccessEventLabels,
  ...customerEventLabels,
  ...fileEventLabels,
  ...accessEventLabels,
  ...auditEventLabels,
} satisfies Record<AuditEventKey, string>;

export function eventLabel(action: string) {
  return Object.hasOwn(eventLabels, action)
    ? eventLabels[action as keyof typeof eventLabels]
    : action;
}

const values: Record<string, string> = {
  ...customerChangeLabels,
  ...userChangeLabels,
};

function label(value: string) {
  return Object.hasOwn(values, value) ? values[value] : undefined;
}

export function changeSummary(value: string) {
  try {
    const changes: unknown = JSON.parse(value);
    if (!changes || typeof changes !== 'object') return null;
    if ('fields' in changes && Array.isArray(changes.fields))
      return changes.fields
        .map((item: unknown) => (typeof item === 'string' ? label(item) : undefined))
        .filter(Boolean)
        .join(', ');
    if ('status' in changes && typeof changes.status === 'string') return label(changes.status);
    if (
      'from' in changes &&
      'to' in changes &&
      typeof changes.from === 'string' &&
      typeof changes.to === 'string'
    )
      return [label(changes.from), label(changes.to)].filter(Boolean).join(' → ');
  } catch {
    return value;
  }
  return null;
}
