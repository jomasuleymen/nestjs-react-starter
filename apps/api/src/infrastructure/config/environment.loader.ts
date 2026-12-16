import { config } from 'dotenv';
import { EnvEnvironment } from './config.constants';

export const loadEnvironment = (): void => {
  if (isProductionEnvironment()) return;
  config({
    path: ['.env.local', '.env'],
    override: false,
    quiet: true,
  });
};

export const isProductionEnvironment = (): boolean =>
  process.env['NODE_ENV']?.trim() === EnvEnvironment.Production;
