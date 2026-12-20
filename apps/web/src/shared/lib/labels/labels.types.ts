import type { AuditEventKey } from '@starter/audit-events';
import type { Action } from '@api/http';

export type EventLabels<Prefix extends string> = Record<
  Extract<AuditEventKey, `${Prefix}.${string}`>,
  string
>;

export type ActionLabels<Prefix extends string> = Record<
  Extract<Action, `${Prefix}.${string}`>,
  string
>;
