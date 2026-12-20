import { z } from 'zod';
import { idleTimeout } from './auth.config';

const days = z.coerce.number().int().min(1).max(36500).optional();
export const retentionConfig = z
  .object({
    SESSION_IDLE_TTL: idleTimeout,
    AUDIT_RETENTION_SECURITY_DAYS: days,
    AUDIT_RETENTION_ADMINISTRATION_DAYS: days,
    AUDIT_RETENTION_BUSINESS_DAYS: days,
  })
  .transform((env) => ({
    idleSeconds: env.SESSION_IDLE_TTL,
    audit: {
      SECURITY: env.AUDIT_RETENTION_SECURITY_DAYS,
      ADMINISTRATION: env.AUDIT_RETENTION_ADMINISTRATION_DAYS,
      BUSINESS: env.AUDIT_RETENTION_BUSINESS_DAYS,
    },
  }))
  .readonly();
