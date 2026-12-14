import { defineConfig } from 'prisma/config';
import { getDatabaseUrl } from './src/infrastructure/config/config.service';
import { DatabaseEnvironment } from './src/infrastructure/config/config.validation';
import { loadEnvironment } from './src/infrastructure/config/environment.loader';

loadEnvironment();
const database = DatabaseEnvironment.safeParse(process.env);
if (!database.success) {
  const fields = database.error.issues.map((issue) => issue.path.join('.'));
  throw new Error(`Invalid database configuration: ${fields.join(', ')}`);
}

export default defineConfig({
  schema: 'prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node --require ts-node/register seed.ts',
  },
  datasource: {
    url: getDatabaseUrl(database.data),
  },
});
