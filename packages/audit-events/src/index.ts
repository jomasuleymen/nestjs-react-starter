import { accessEvents } from './access.events.js';
import { auditEvents } from './audit.events.js';
import { authEvents } from './auth.events.js';
import { customerEvents } from './customers.events.js';
import { fileEvents } from './files.events.js';
import { userAccessEvents, userEvents } from './users.events.js';

export const AUDIT_EVENTS = {
  ...userEvents,
  ...authEvents,
  ...userAccessEvents,
  ...customerEvents,
  ...fileEvents,
  ...accessEvents,
  ...auditEvents,
} as const;

export type AuditEventKey = keyof typeof AUDIT_EVENTS;
