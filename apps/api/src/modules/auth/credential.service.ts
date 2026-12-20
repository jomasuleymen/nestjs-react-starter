import type { Prisma, TokenPurpose } from '@generated/prisma/client';
import { EnvConfigService } from '@infra/config/config.service';
import { PrismaService } from '@infra/database/prisma.service';
import { AuditService } from '@modules/audit/audit.service';
import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import type { CredentialDto } from './dto/credential.dto';
import { PasswordService } from './password.service';

function digest(purpose: TokenPurpose, token: string) {
  return createHash('sha256').update(purpose).update(token).digest('hex');
}
function invalidLink() {
  return new BadRequestException('Ссылка недействительна или истекла');
}

@Injectable()
export class CredentialService {
  constructor(
    private readonly db: PrismaService,
    private readonly config: EnvConfigService,
    private readonly passwords: PasswordService,
    private readonly audit: AuditService,
  ) {}

  async issue(
    tx: Prisma.TransactionClient,
    userId: string,
    actorId: string,
    purpose: TokenPurpose,
  ) {
    const activation = purpose === 'ACTIVATION';
    const status = activation ? 'PENDING' : 'ACTIVE';
    const user = await tx.user.findFirst({ where: { id: userId, status }, select: { id: true } });
    if (!user) throw new ConflictException('Ссылка недоступна для этого статуса');
    const token = randomBytes(32).toString('base64url');
    const config = this.config.auth;
    const createdAt = new Date();
    const expiresAt = new Date(
      createdAt.getTime() + 1000 * (activation ? config.activationSeconds : config.resetSeconds),
    );
    const data = { createdBy: actorId, tokenHash: digest(purpose, token), createdAt, expiresAt };
    const where = { userId_purpose: { userId, purpose } };
    const previous = await tx.userToken.findUnique({ where, select: { id: true } });
    await tx.userToken.upsert({
      where,
      create: { userId, purpose, ...data },
      update: data,
      select: { id: true },
    });
    await this.audit.record(tx, {
      category: 'SECURITY',
      action: 'credential.issued',
      actorId,
      entityType: 'User',
      entityId: userId,
      metadata: { purpose, replaced: !!previous, expiresAt: expiresAt.toISOString() },
    });
    return config.webOrigin + (activation ? '/activate' : '/reset-password') + '#token=' + token;
  }

  async consume(purpose: TokenPurpose, { token, password }: CredentialDto) {
    const activation = purpose === 'ACTIVATION';
    const status = activation ? 'PENDING' : 'ACTIVE';
    const tokenHash = digest(purpose, token);
    const match = await this.db.userToken.findFirst({
      where: { purpose, tokenHash, expiresAt: { gt: new Date() }, user: { status } },
      select: { userId: true },
    });
    if (!match) throw invalidLink();
    const passwordHash = await this.passwords.hashPassword(password);
    const { userId } = match;
    await this.db.$transaction(async (tx) => {
      const now = new Date();
      const changed = await tx.user.updateMany({
        where: { id: userId, status },
        data: {
          passwordHash,
          passwordChangedAt: now,
          ...(activation
            ? { status: 'ACTIVE', activatedAt: now, statusChangedAt: now, statusChangedBy: userId }
            : {}),
        },
      });
      if (!changed.count) throw invalidLink();
      const used = await tx.userToken.deleteMany({
        where: { userId, purpose, tokenHash, expiresAt: { gt: new Date() } },
      });
      if (!used.count) throw invalidLink();
      const links = await tx.userToken.deleteMany({ where: { userId } });
      const sessions = await tx.session.deleteMany({ where: { userId } });
      await this.audit.record(tx, {
        category: 'SECURITY',
        action: activation ? 'user.activated' : 'password.reset',
        actorId: userId,
        entityType: 'User',
        entityId: userId,
        metadata: { revokedSessions: sessions.count, revokedLinks: links.count },
      });
    });
  }
}
