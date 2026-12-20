import { AuditCategory, AuditOutcome } from '@starter/api-client';
import { z } from 'zod';

export const auditSearch = z
  .object({
    category: z.enum(AuditCategory).optional().catch(undefined),
    outcome: z.enum(AuditOutcome).optional().catch(undefined),
    action: z.string().trim().min(1).max(128).optional().catch(undefined),
    actorId: z.uuid().optional().catch(undefined),
    entityType: z
      .enum(['User', 'Customer', 'Role', 'Permission', 'File'])
      .optional()
      .catch(undefined),
    entityId: z.uuid().optional().catch(undefined),
    createdFrom: z.iso.datetime().optional().catch(undefined),
    createdBefore: z.iso.datetime().optional().catch(undefined),
    page: z.int().min(1).max(1000000).catch(1),
    size: z.literal([10, 20, 50]).catch(20),
  })
  .transform((search) =>
    search.createdFrom &&
    search.createdBefore &&
    Date.parse(search.createdFrom) < Date.parse(search.createdBefore)
      ? search
      : { ...search, createdFrom: undefined, createdBefore: undefined },
  );
export type AuditSearch = z.infer<typeof auditSearch>;
