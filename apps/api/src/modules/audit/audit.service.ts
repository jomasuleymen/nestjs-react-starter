import { AUDIT_EVENTS, type AuditEventKey } from '@starter/audit-events';
import StringUtils from '@common/utils/string.utils';
import { recheckActor } from '@modules/access/policy';
import type { AuditSearchDto, AuditPageDto } from './dto/audit.dto';
import { RequestContextService, type RequestUser } from '@common/request-context';
import type { Prisma } from '@generated/prisma/client';
import { PrismaService } from '@infra/database/prisma.service';
import { ForbiddenException, Injectable } from '@nestjs/common';
import { isIP } from 'node:net';
import type { HistoryPageDto } from './dto/history.dto';

type EventData = Pick<
  Prisma.AuditLogCreateManyInput,
  'actorId' | 'entityId' | 'reason' | 'changes' | 'metadata'
> & { action: AuditEventKey };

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
      data: events.map((event) => ({
        ...event,
        ...AUDIT_EVENTS[event.action],
        ...tracking,
        outcome: 'SUCCESS',
      })),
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

  list(query: AuditSearchDto, exporter?: RequestUser): Promise<AuditPageDto> {
    const {
      category,
      outcome,
      action,
      entityType,
      entityId,
      actorId,
      createdFrom,
      createdBefore,
      page,
      size,
    } = query;
    const where: Prisma.AuditLogWhereInput = {
      category,
      outcome,
      entityType,
      entityId,
      actorId,
      action: action
        ? { contains: StringUtils.escapeLike(action), mode: 'insensitive' }
        : undefined,
      createdAt: { gte: createdFrom, lt: createdBefore },
    };
    return this.db.$transaction(
      async (tx) => {
        if (exporter) {
          const { effectiveActions } = await recheckActor(tx, exporter);
          if (!effectiveActions['audit.view'] || !effectiveActions['audit.export'])
            throw new ForbiddenException();
        }
        const rows = await tx.auditLog.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (page - 1) * size,
          take: size,
          select: {
            id: true,
            createdAt: true,
            category: true,
            outcome: true,
            action: true,
            entityType: true,
            entityId: true,
            actorId: true,
            actor: { select: { login: true } },
            requestId: true,
            reason: true,
            changes: true,
          },
        });
        const total = await tx.auditLog.count({ where });
        if (exporter)
          await this.record(tx, {
            action: 'audit.export',
            actorId: exporter.id,
            metadata: { page, size, count: rows.length },
          });
        return {
          items: rows.map(({ actor, changes, ...row }) => ({
            ...row,
            actor: actor?.login ?? null,
            changes: changes === null ? null : JSON.stringify(changes),
          })),
          total,
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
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
