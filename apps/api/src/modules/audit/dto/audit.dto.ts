import { paginationSchema } from '@common/http/pagination.dto';
import { AuditCategory, AuditOutcome } from '@generated/prisma/enums';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

export const auditSearchSchema = paginationSchema
  .extend({
    category: z.enum(AuditCategory).optional(),
    outcome: z.enum(AuditOutcome).optional(),
    action: z.string().trim().min(1).max(128).optional(),
    actorId: z.uuid().optional(),
    entityId: z.uuid().optional(),
    entityType: z.enum(['Customer', 'User', 'Role', 'Permission', 'File']).optional(),
    createdFrom: z.iso.datetime().optional(),
    createdBefore: z.iso.datetime().optional(),
  })
  .refine(
    ({ createdFrom, createdBefore }) =>
      !createdFrom || !createdBefore || Date.parse(createdFrom) < Date.parse(createdBefore),
    { path: ['createdBefore'], message: 'Проверьте диапазон дат' },
  );
export type AuditSearchDto = z.infer<typeof auditSearchSchema>;

export class AuditEventDto {
  id: string;
  createdAt: Date;
  @ApiProperty({ enum: AuditCategory, enumName: 'AuditCategory' }) category: AuditCategory;
  action: string;
  @ApiProperty({ enum: AuditOutcome, enumName: 'AuditOutcome' }) outcome: AuditOutcome;
  @ApiProperty({ type: String, nullable: true }) actorId: string | null;
  @ApiProperty({ type: String, nullable: true }) actor: string | null;
  @ApiProperty({ type: String, nullable: true }) entityType: string | null;
  @ApiProperty({ type: String, nullable: true }) entityId: string | null;
  @ApiProperty({ type: String, nullable: true }) requestId: string | null;
  @ApiProperty({ type: String, nullable: true }) reason: string | null;
  @ApiProperty({ type: String, nullable: true }) changes: string | null;
}
export class AuditPageDto {
  items: AuditEventDto[];
  total: number;
}
