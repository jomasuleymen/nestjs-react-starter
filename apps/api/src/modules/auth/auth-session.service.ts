import StringUtils from '@common/utils/string.utils';
import { UserStatus } from '@generated/prisma/client';
import { EnvConfigService } from '@infra/config/config.service';
import { PrismaService } from '@infra/database/prisma.service';
import { Injectable } from '@nestjs/common';
import {
  AuthenticatedUser,
  AuthSessionRecord,
  CreateSessionInput,
  RefreshSessionInput,
  SessionMetadata,
} from './auth.types';

@Injectable()
export class AuthSessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: EnvConfigService,
  ) {}

  private expiredBefore(): Date {
    return new Date(Date.now() - this.config.auth.refreshTtlSeconds * 1000);
  }

  async createSession(input: CreateSessionInput): Promise<AuthSessionRecord> {
    await this.prisma.session.deleteMany({
      where: { userId: input.userId, lastSeenAt: { lt: this.expiredBefore() } },
    });
    return this.prisma.session.create({
      data: {
        userId: input.userId,
        expiresAt: new Date(Date.now() + this.config.auth.refreshTtlSeconds * 1000),
        ...this.toSessionTrackingUpdate(input.metadata),
      },
      select: {
        id: true,
      },
    });
  }

  findActiveUser(id: string, userId: string): Promise<AuthenticatedUser | null> {
    return this.prisma.user.findFirst({
      where: {
        id: userId,
        status: UserStatus.ACTIVE,
        sessions: { some: { id, lastSeenAt: { gte: this.expiredBefore() } } },
      },
      select: { id: true, login: true, role: true },
    });
  }

  async refreshSession(input: RefreshSessionInput): Promise<AuthenticatedUser | undefined> {
    const [session] = await this.prisma.session.updateManyAndReturn({
      where: {
        id: input.sessionId,
        userId: input.userId,
        lastSeenAt: { gte: this.expiredBefore() },
        user: { status: UserStatus.ACTIVE },
      },
      data: this.toSessionTrackingUpdate(input.metadata),
      select: { user: { select: { id: true, login: true, role: true } } },
    });
    return session?.user;
  }

  async revokeSession(id: string, userId: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { id, userId } });
  }

  private toSessionTrackingUpdate(metadata: SessionMetadata) {
    return {
      lastSeenAt: new Date(),
      userAgent: StringUtils.truncate(metadata.userAgent, 512),
      ipAddress: StringUtils.truncate(metadata.ipAddress, 45),
    };
  }
}
