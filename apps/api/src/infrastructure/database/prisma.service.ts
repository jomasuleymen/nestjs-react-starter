import { createCaslExtension } from '@casl/prisma/runtime';
import { Prisma, PrismaClient } from '@generated/prisma/client';
import { ConflictException, Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { EnvConfigService } from '../config/config.service';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: EnvConfigService) {
    const adapter = new PrismaPg({
      connectionString: config.database.url,
    });

    super({
      adapter,
      log: config.database.logging ? ['query', 'error', 'warn'] : ['error', 'warn'],
    });

    return createCaslExtension()(this);
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}

export async function serializable<T>(
  prisma: PrismaService,
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(work, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2034') {
        throw error;
      }
    }
  }
  throw new ConflictException('Данные изменились. Повторите операцию.');
}
