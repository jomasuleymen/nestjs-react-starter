export enum EnvEnvironment {
  Development = 'development',
  Production = 'production',
}

export const PINO_LOG_LEVEL = {
  Fatal: 'fatal',
  Error: 'error',
  Warn: 'warn',
  Info: 'info',
  Debug: 'debug',
  Trace: 'trace',
  Silent: 'silent',
} as const;
