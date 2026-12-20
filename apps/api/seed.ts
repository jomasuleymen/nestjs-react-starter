import { ADMIN_ROLE } from '@starter/access';
import { AUDIT_EVENTS } from '@starter/audit-events';
import { PrismaPg } from '@prisma/adapter-pg';
import { z } from 'zod';

import { MANAGER_GRANTS } from './src/modules/access/manager.grants';
import { PrismaClient } from './src/generated/prisma/client';
import {
  DatabaseEnvironment,
  getDatabaseUrl,
} from './src/infrastructure/config/sections/database.config';
import { loadEnvironment } from './src/infrastructure/config/environment.loader';
import { PasswordService, passwordSchema } from './src/modules/auth/password.service';

const seedEnvironment = DatabaseEnvironment.extend({
  SEED_ADMIN_LOGIN: z.string().trim().toLowerCase().min(3).max(50),
  SEED_ADMIN_EMAIL: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  SEED_ADMIN_FIRST_NAME: z.string().trim().min(1).max(100),
  SEED_ADMIN_LAST_NAME: z.string().trim().min(1).max(100),
  SEED_ADMIN_PASSWORD: passwordSchema,
});

async function seed() {
  loadEnvironment();
  const result = seedEnvironment.safeParse(process.env);
  if (!result.success) {
    const fields = result.error.issues.map((issue) => issue.path.join('.'));
    console.error('Invalid seed configuration:', fields.join(', '));
    process.exitCode = 1;
    return;
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: getDatabaseUrl(result.data) }),
  });
  try {
    const passwordHash = await new PasswordService().hashPassword(result.data.SEED_ADMIN_PASSWORD);
    const env = result.data;
    const created = await prisma.$transaction(
      async (tx) => {
        const admin = await tx.role.upsert({
          where: { key: ADMIN_ROLE },
          create: { key: ADMIN_ROLE, name: 'Администратор' },
          update: {},
          select: { id: true },
        });
        await tx.role.upsert({
          where: { key: 'manager' },
          create: {
            key: 'manager',
            name: 'Менеджер',
            permissions: {
              create: {
                permission: {
                  connectOrCreate: {
                    where: { key: 'manager-defaults' },
                    create: {
                      key: 'manager-defaults',
                      name: 'Базовые права менеджера',
                      actions: {
                        create: Object.entries(MANAGER_GRANTS).map(([actionKey, grantLevel]) => ({
                          actionKey,
                          grantLevel,
                        })),
                      },
                    },
                  },
                },
              },
            },
          },
          update: {},
        });
        const now = new Date();
        const [user] = await tx.user.createManyAndReturn({
          data: [
            {
              login: env.SEED_ADMIN_LOGIN,
              email: env.SEED_ADMIN_EMAIL,
              firstName: env.SEED_ADMIN_FIRST_NAME,
              lastName: env.SEED_ADMIN_LAST_NAME,
              passwordHash,
              status: 'ACTIVE',
              activatedAt: now,
              passwordChangedAt: now,
            },
          ],
          skipDuplicates: true,
          select: { id: true },
        });
        if (user) {
          await tx.userRoleAssignment.create({ data: { userId: user.id, roleId: admin.id } });
          await tx.auditLog.create({
            data: {
              ...AUDIT_EVENTS['user.bootstrap'],
              action: 'user.bootstrap',
              outcome: 'SUCCESS',
              entityId: user.id,
              changes: { role: ADMIN_ROLE },
            },
          });
        }
        const active = await tx.user.count({
          where: {
            status: 'ACTIVE',
            passwordHash: { not: null },
            roles: { some: { roleId: admin.id, expiresAt: null } },
          },
        });
        if (!active) throw new Error('No active administrator');
        return Boolean(user);
      },
      { isolationLevel: 'Serializable' },
    );
    console.info(created ? 'Administrator created.' : 'Login or email exists. Account unchanged.');
  } finally {
    await prisma.$disconnect();
  }
}

seed().catch(() => {
  console.error(
    'Administrator seed failed. Check database, profile conflicts and active admin membership.',
  );
  process.exitCode = 1;
});
