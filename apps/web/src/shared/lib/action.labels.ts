import type { Action } from '@api/http';

import { auditActionLabels } from './labels/audit.labels';
import { customerActionLabels } from './labels/customers.labels';
import { fileActionLabels } from './labels/files.labels';
import { workspaceActionLabels } from './labels/workspace.labels';

export const actionLabels = {
  ...workspaceActionLabels,
  ...fileActionLabels,
  ...customerActionLabels,
  ...auditActionLabels,
} satisfies Record<Action, string>;

export const levelLabels = {
  ALLOW: 'Разрешено',
  OWN: 'Свои клиенты',
  ALL: 'Все клиенты',
  DENY: 'Запрещено',
  INHERIT: 'По ролям',
};
