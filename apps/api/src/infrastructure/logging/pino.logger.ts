import { getRequestPath } from '@common/http/request-path';
import { RequestContextService } from '@common/request-context';
import { Params } from 'nestjs-pino';
import pino from 'pino';
import { PrettyOptions } from 'pino-pretty';
import { EnvConfigService } from '../config/config.service';

const HEALTH_CHECK_PATHS = new Set(['/health', '/api/health']);

const basePinoHttpConfig = (
  envConfigService: EnvConfigService,
  requestContext: RequestContextService,
) =>
  ({
    level: envConfigService.runtime.logLevel,
    timestamp: pino.stdTimeFunctions.isoTime,
    mixin: () => {
      // Pino mutates the returned object. Never pass the CLS store itself.
      const context = requestContext.getContext();
      if (!context) return {};
      const { user, jobId, queue, attempt } = context;
      return { userId: user?.id, jobId, queue, attempt };
    },
    formatters: {
      level: (label) => ({ level: label.toUpperCase() }),
    },
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'res.headers["set-cookie"]',
        '*.password',
        '*.token',
        '*.accessToken',
        '*.refreshToken',
        '*.secret',
        '*.accessKey',
        '*.secretKey',
      ],
      censor: '[REDACTED]',
    },
    serializers: {
      err: pino.stdSerializers.err,
      req: (req) => ({
        id: req.id,
        method: req.method,
        url: getRequestPath(req.url),
        remoteAddress: req.remoteAddress,
        remotePort: req.remotePort,
      }),
      res: (res) => ({
        statusCode: res.statusCode,
      }),
    },
    autoLogging: {
      ignore: (req) => HEALTH_CHECK_PATHS.has(req.url ?? ''),
    },
  }) satisfies Params['pinoHttp'];

export const pinoConfig = (
  config: EnvConfigService,
  requestContext: RequestContextService,
): Params => {
  const pinoHttp = basePinoHttpConfig(config, requestContext);
  if (config.runtime.production) return { pinoHttp };

  return {
    pinoHttp: {
      ...pinoHttp,
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'yyyy-MM-dd HH:mm:ss',
          levelFirst: false,
          ignore: 'pid,hostname,context',
          messageFormat: `{if context}[{context}] {end}{msg}`,
        } as PrettyOptions,
      },
    },
  };
};
