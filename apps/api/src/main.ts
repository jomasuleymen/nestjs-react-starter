import { bootstrapHttpApplication, handleBootstrapError } from '@app/application.bootstrap';
import { loadEnvironment } from '@infra/config/environment.loader';
import { ApiModule } from './app/api/api.module';

async function main(): Promise<void> {
  loadEnvironment();
  await bootstrapHttpApplication(ApiModule);
}

void main().catch(handleBootstrapError);
