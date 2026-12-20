import { RequestContextService } from '@common/request-context';
import type { Prisma } from '@generated/prisma/client';
import { PrismaService } from '@infra/database/prisma.service';
import { Injectable } from '@nestjs/common';
import { isIP } from 'node:net';
import type { HistoryPageDto } from './dto/history.dto';

type EventData = Pick<
  Prisma.AuditLogCreateManyInput,
  'category' | 'action' | 'actorId' | 'entityType' | 'entityId' | 'reason' | 'changes' | 'metadata'
>;

@Injectable()
export class AuditService {
  constructor(
    private readonly context: RequestContextService,
    private readonly db: PrismaService,
  ) {}

  private tracking() {
    const { requestId, clientIp, userAgent } = this.context.getContext() ?? {};
    return { requestId, ipAddress: clientIp && isIP(clientIp) ? clientIp : undefined, userAgent };
  }

  async record(tx: Prisma.TransactionClient, event: EventData) {
    await this.recordMany(tx, [event]);
  }

  async recordMany(tx: Prisma.TransactionClient, events: EventData[]) {
    const tracking = this.tracking();
    await tx.auditLog.createMany({
      data: events.map((event) => ({ ...event, ...tracking, outcome: 'SUCCESS' })),
    });
  }

  async failure(action: string, status: number) {
    await this.db.auditLog.create({
      data: {
        ...this.tracking(),
        category: 'SECURITY',
        action,
        actorId: this.context.getUser()?.id,
        outcome: status === 403 ? 'DENIED' : 'FAILURE',
        metadata: { status },
      },
      select: { id: true },
    });
  }

  async history(
    tx: Prisma.TransactionClient,
    entityType: 'User' | 'Customer',
    entityId: string,
    page: number,
    size: number,
  ): Promise<HistoryPageDto> {
    const where = { entityType, entityId, outcome: 'SUCCESS' as const };
    const rows = await tx.auditLog.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * size,
      take: size,
      select: {
        id: true,
        createdAt: true,
        action: true,
        actor: { select: { firstName: true, lastName: true } },
        changes: true,
      },
    });
    const items = rows.map(({ id, createdAt, action, actor, changes }) => {
      const safe =
        changes && typeof changes === 'object' && !Array.isArray(changes)
          ? Object.entries(changes).filter(([key]) =>
              [
                'fields',
                'from',
                'to',
                'status',
                'assigneeId',
                'role',
                'actionKey',
                'effect',
                'expiresAt',
              ].includes(key),
            )
          : [];
      return {
        id,
        createdAt,
        action,
        actor: actor ? [actor.firstName, actor.lastName].join(' ') : null,
        changes: safe.length ? JSON.stringify(Object.fromEntries(safe)) : null,
      };
    });
    return { items, total: await tx.auditLog.count({ where }) };
  }
}
