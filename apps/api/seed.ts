import { PrismaPg } from '@prisma/adapter-pg';
import { z } from 'zod';

import { PrismaClient, UserRole } from './src/generated/prisma/client';
import {
  DatabaseEnvironment,
  getDatabaseUrl,
} from './src/infrastructure/config/sections/database.config';
import {
  isProductionEnvironment,
  loadEnvironment,
} from './src/infrastructure/config/environment.loader';
import { PasswordService, passwordSchema } from './src/modules/auth/password.service';

const seedEnvironment = DatabaseEnvironment.extend({
  SEED_ADMIN_LOGIN: z.string().trim().toLowerCase().min(3).max(50),
  SEED_ADMIN_PASSWORD: passwordSchema.refine(
    (value) => !isProductionEnvironment() || value.length >= 12,
  ),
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
    const { count } = await prisma.user.createMany({
      data: [{ login: result.data.SEED_ADMIN_LOGIN, passwordHash, role: UserRole.ADMIN }],
      skipDuplicates: true,
    });
    console.info(count ? 'Administrator created.' : 'Login already exists. Account unchanged.');
  } finally {
    await prisma.$disconnect();
  }
}

seed().catch(() => {
  console.error('Administrator seed failed. Check the database connection and applied migrations.');
  process.exitCode = 1;
});
