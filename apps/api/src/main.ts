import { ApiModule } from '@app/api/api.module';
import { bootstrapHttpApplication, handleBootstrapError } from '@app/application.bootstrap';
import { loadEnvironment } from '@infra/config/environment.loader';

async function main(): Promise<void> {
  loadEnvironment();
  await bootstrapHttpApplication(ApiModule);
}

void main().catch(handleBootstrapError);
