import { bootstrapBackgroundApplication, handleBootstrapError } from '@app/application.bootstrap';
import { parseBackgroundRuntimeConfig } from '@app/background/background.config';
import { BackgroundModule } from '@app/background/background.module';
import { loadEnvironment } from '@infra/config/environment.loader';

async function main(): Promise<void> {
  loadEnvironment();
  const runtime = parseBackgroundRuntimeConfig();
  const name = `Background ${runtime.role} (${runtime.jobs.join(', ')})`;

  await bootstrapBackgroundApplication(BackgroundModule.register(runtime), name);
}

void main().catch(handleBootstrapError);
