import ms from 'ms';
import { z } from 'zod';
import { EnvEnvironment } from '../config.constants';
import { nodeEnvironment } from './runtime.config';

const secret = z.string().refine((value) => value.trim().length >= 32);
const duration = z
  .string()
  .trim()
  .transform((value) => (value ? Math.floor(ms(value as ms.StringValue) / 1000) : 0))
  .pipe(z.number().int().positive());

export const idleTimeout = duration.prefault('30m');

export const authConfig = z
  .object({
    NODE_ENV: nodeEnvironment,
    WEB_ORIGIN: z
      .url({ protocol: /^https?$/ })
      .refine((value) => URL.parse(value)?.origin === value)
      .default('http://localhost:5173'),
    SESSION_IDLE_TTL: idleTimeout,
    SESSION_ABSOLUTE_TTL: duration.prefault('7d'),
    ACTIVATION_TTL: duration.prefault('24h'),
    PASSWORD_RESET_TTL: duration.prefault('30m'),
    JWT_ACCESS_SECRET: secret,
    JWT_REFRESH_SECRET: secret,
    JWT_ACCESS_TOKEN_TTL: duration,
    JWT_REFRESH_TOKEN_TTL: duration,
  })
  .superRefine((env, ctx) => {
    if (env.SESSION_IDLE_TTL > env.SESSION_ABSOLUTE_TTL)
      ctx.addIssue({
        code: 'custom',
        path: ['SESSION_IDLE_TTL'],
        message: 'Idle timeout exceeds absolute timeout',
      });
    if (
      env.NODE_ENV === EnvEnvironment.Production &&
      !env.WEB_ORIGIN.startsWith('https://') &&
      URL.parse(env.WEB_ORIGIN)?.hostname !== 'localhost'
    )
      ctx.addIssue({ code: 'custom', path: ['WEB_ORIGIN'], message: 'Use HTTPS' });
    if (env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_REFRESH_SECRET'],
        message: 'Use independent JWT keys',
      });
    }
    if (env.NODE_ENV === EnvEnvironment.Production) {
      for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'] as const) {
        if (/^replace[-_]/i.test(env[key].trim())) {
          ctx.addIssue({ code: 'custom', path: [key], message: 'Replace the example key' });
        }
      }
    }
  })
  .transform((env) => ({
    webOrigin: env.WEB_ORIGIN,
    idleSeconds: env.SESSION_IDLE_TTL,
    absoluteSeconds: env.SESSION_ABSOLUTE_TTL,
    activationSeconds: env.ACTIVATION_TTL,
    resetSeconds: env.PASSWORD_RESET_TTL,
    accessSecret: env.JWT_ACCESS_SECRET,
    refreshSecret: env.JWT_REFRESH_SECRET,
    accessTtlSeconds: env.JWT_ACCESS_TOKEN_TTL,
    refreshTtlSeconds: env.JWT_REFRESH_TOKEN_TTL,
  }))
  .readonly();
