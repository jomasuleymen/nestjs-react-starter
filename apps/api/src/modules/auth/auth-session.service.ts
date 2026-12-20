import { resolveAccess } from '@modules/access/policy';
import type { RequestUser } from '@common/request-context';
import StringUtils from '@common/utils/string.utils';
import type { Prisma } from '@generated/prisma/client';
import { EnvConfigService } from '@infra/config/config.service';
import { PrismaService } from '@infra/database/prisma.service';
import { AuditService } from '@modules/audit/audit.service';
import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { SessionMetadata } from './auth.types';
import type { SessionDto } from './dto/session.dto';

@Injectable()
export class AuthSessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: EnvConfigService,
    private readonly audit: AuditService,
  ) {}

  private active(userId: string, now: Date) {
    return {
      userId,
      user: { status: 'ACTIVE' },
      expiresAt: { gt: now },
      lastSeenAt: { gt: new Date(now.getTime() - 1000 * this.config.auth.idleSeconds) },
    } satisfies Prisma.SessionWhereInput;
  }

  createSession(
    tx: Prisma.TransactionClient,
    userId: string,
    metadata: SessionMetadata,
    now: Date,
  ) {
    return tx.session.create({
      data: {
        userId,
        createdAt: now,
        lastSeenAt: now,
        expiresAt: new Date(now.getTime() + this.config.auth.absoluteSeconds * 1000),
        userAgent: StringUtils.truncate(metadata.userAgent, 512),
        ipAddress: StringUtils.truncate(metadata.ipAddress, 45),
      },
      select: { id: true },
    });
  }

  async findActiveUser(id: string, userId: string): Promise<RequestUser | null> {
    const session = await this.prisma.session.findFirst({
      where: { id, ...this.active(userId, new Date()) },
      select: { user: { select: { id: true, login: true } } },
    });
    return session
      ? { ...session.user, sessionId: id, ...(await resolveAccess(this.prisma, userId)) }
      : null;
  }

  async activity(user: RequestUser) {
    const now = new Date();
    const result = await this.prisma.session.updateMany({
      where: { id: user.sessionId, ...this.active(user.id, now) },
      data: { lastSeenAt: now },
    });
    if (!result.count) throw new UnauthorizedException();
  }

  async list(userId: string, currentId: string): Promise<SessionDto[]> {
    const sessions = await this.prisma.session.findMany({
      where: this.active(userId, new Date()),
      orderBy: { lastSeenAt: 'desc' },
      select: {
        id: true,
        createdAt: true,
        lastSeenAt: true,
        expiresAt: true,
        userAgent: true,
        ipAddress: true,
      },
    });
    return sessions.map((session) => ({
      ...session,
      current: session.id === currentId,
      idleExpiresAt: new Date(session.lastSeenAt.getTime() + 1000 * this.config.auth.idleSeconds),
    }));
  }

  async revokeSession(id: string, userId: string, actorId: string, logout = false) {
    await this.prisma.$transaction((tx) => this.revoke(tx, id, userId, actorId, logout));
  }

  async revoke(
    tx: Prisma.TransactionClient,
    id: string,
    userId: string,
    actorId: string,
    logout = false,
  ) {
    const removed = await tx.session.deleteMany({ where: { id, userId } });
    if (!removed.count) {
      if (logout) return;
      throw new NotFoundException();
    }
    await this.audit.record(tx, {
      category: 'SECURITY',
      action: logout ? 'auth.logout' : 'session.revoked',
      actorId,
      entityType: 'User',
      entityId: userId,
      metadata: { sessionId: id },
    });
  }
}
