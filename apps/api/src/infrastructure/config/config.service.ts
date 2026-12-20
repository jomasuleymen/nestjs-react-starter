import { retentionConfig } from './sections/retention.config';
import type { z } from 'zod';
import { validate } from './config.validation';
import { authConfig } from './sections/auth.config';
import { databaseConfig } from './sections/database.config';
import { httpConfig } from './sections/http.config';
import { redisConfig } from './sections/redis.config';
import { runtimeConfig } from './sections/runtime.config';
import { storageConfig } from './sections/storage.config';

export class EnvConfigService {
  readonly runtime;
  readonly redis;
  readonly database;

  readonly #env: NodeJS.ProcessEnv;
  #retention?: z.infer<typeof retentionConfig>;
  #http?: z.infer<typeof httpConfig>;
  #auth?: z.infer<typeof authConfig>;
  #storage?: z.infer<typeof storageConfig>;

  constructor(env: NodeJS.ProcessEnv) {
    this.#env = { ...env };
    this.runtime = validate(runtimeConfig, env);
    this.redis = validate(redisConfig, env);
    this.database = validate(databaseConfig, env);
    Object.freeze(this);
  }

  // Consumers validate these sections at startup without requiring unrelated secrets in jobs.
  get retention() {
    return (this.#retention ??= validate(retentionConfig, this.#env));
  }

  get http() {
    return (this.#http ??= validate(httpConfig, this.#env));
  }

  get auth() {
    return (this.#auth ??= validate(authConfig, this.#env));
  }

  get storage() {
    return (this.#storage ??= validate(storageConfig, this.#env));
  }
}
