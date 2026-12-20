import { AuditCategory, type Prisma } from '@generated/prisma/client';
import { EnvConfigService } from '@infra/config/config.service';
import { PrismaService } from '@infra/database/prisma.service';
import { Injectable } from '@nestjs/common';

const batch = { take: 500, select: { id: true }, orderBy: { id: 'asc' } } as const;
const ids = (rows: { id: string }[]) => ({ in: rows.map((row) => row.id) });

@Injectable()
export class RetentionService {
  private readonly settings;
  constructor(
    private readonly db: PrismaService,
    config: EnvConfigService,
  ) {
    this.settings = config.retention;
  }

  async cleanup(now = new Date()) {
    const expired = { expiresAt: { lte: now } };
    const idle = new Date(now.getTime() - this.settings.idleSeconds * 1000);
    const inactive = { OR: [expired, { lastSeenAt: { lte: idle } }] };
    const tokens = await this.db.userToken.findMany({ ...batch, where: expired });
    const sessions = await this.db.session.findMany({ ...batch, where: inactive });
    const tokensRemoved = await this.db.userToken.deleteMany({
      where: { ...expired, id: ids(tokens) },
    });
    const sessionsRemoved = await this.db.session.deleteMany({
      where: { ...inactive, id: ids(sessions) },
    });
    let events = 0;
    for (const category of Object.values(AuditCategory)) {
      const days = this.settings.audit[category];
      if (!days) continue;
      const where: Prisma.AuditLogWhereInput = {
        category,
        createdAt: { lt: new Date(now.getTime() - days * 86400000) },
      };
      const rows = await this.db.auditLog.findMany({
        ...batch,
        where,
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      });
      events += (await this.db.auditLog.deleteMany({ where: { ...where, id: ids(rows) } })).count;
    }
    return { tokens: tokensRemoved.count, sessions: sessionsRemoved.count, events };
  }
}
