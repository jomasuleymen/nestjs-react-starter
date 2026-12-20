# Application Architecture

This project is a feature-first modular monolith. It has one codebase and one
build artifact with separate API and background entrypoints.

## Structure

```text
src/
  main.ts                         # API entrypoint
  background.ts                   # Worker/scheduler entrypoint
  api.module.ts                   # HTTP feature registration
  background.module.ts            # Worker and scheduler registration
  app/                            # Process bootstrap and HTTP setup
    application.bootstrap.ts
    api/
    background/
  modules/                        # Business features
    access/
    audit/
    auth/
    customers/
    users/
    files/
      cleanup/
      dto/
      object-storage/
      queue/
  infrastructure/                 # Database, config, logging, queues, cache
  common/                         # Reusable non-business building blocks
  generated/                      # Generated Prisma client
```

## Dependency Rules

```text
api.module.ts, background.module.ts -> modules -> infrastructure
entrypoints -> app -> infrastructure
app, modules, infrastructure -> common
```

- The two root modules compose features. `app` handles startup and HTTP setup.
  Oxlint blocks imports from `modules` in `app`.
- `modules/<domain>` owns its controllers, services, DTOs, persistence calls,
  integration ports, job contracts, producers, workers, and schedulers.
- `infrastructure` owns technical integrations shared across domains. Only
  `InfrastructureModule` is global.
- `common` contains no feature-specific business logic and does not import from
  `app` or `modules`.
- Use relative imports inside one feature and layer aliases across boundaries:
  `@app/*`, `@modules/*`, `@infra/*`, `@common/*`, and `@generated/*`.
- Export only providers that another feature or process composition actually
  consumes.

## Adding A Domain

Start flat and add folders only when the domain grows:

```text
modules/<domain>/
  <domain>.module.ts
  <domain>.controller.ts
  <domain>.service.ts
  dto/
  queue/                           # Only when background work exists
```

Keep API controllers and synchronous providers in the feature module. A
background worker may import that feature module when it needs an exported
provider. Split out a core module only when importing the complete feature has a
concrete runtime cost or creates a dependency cycle. Register feature modules in
`ApiModule` and worker/scheduler modules in `BackgroundModule`.

Do not introduce repositories, use-case classes, events, or new shared
abstractions until a concrete second use case requires them.

## Current Feature Boundaries

### Auth

`AuthService` coordinates login, refresh, logout and access-token validation.
Token creation, password verification and session persistence are focused
providers. Login records client metadata, activity time and an absolute
deadline. Users administration shares the exported session and credential
services for revocation and one-time link issuance.

### Access and audit

The guard reloads live roles and effective actions. Administrative mutations
recheck the actor inside the transaction. Customer queries intersect the CASL
scope with request filters. Use the same transaction for the business write and
its projected audit event. Failed security attempts are recorded separately. The
HTTP entrypoint owns audit browsing. The maintenance worker owns expiry.

### Files

`FilesService` owns file lifecycle and authorization by `ownerUserId`.
`FileCleanupService` owns retryable physical deletion. S3 is an adapter behind
the `OBJECT_STORAGE` injection token, so application services do not depend on
AWS SDK types or translate AWS errors directly. HTTP and worker share
`ObjectStorageModule`. The HTTP process attempts deletion immediately. The
worker retries unfinished deletions without loading the controller.

## Request and response boundaries

Use `@Body({ schema: loginSchema })` with a strict Zod object, a stable
`.meta({ id: 'LoginDto' })` and a DTO type derived with `z.infer`. The global
Standard Schema pipe handles parameters with a schema. A bare `@Body()` would
skip validation. Keep explicit pipes for scalar parameters. The HTTP error
filter emits status 400 and `VALIDATION_FAILED` for invalid bodies.

Project responses onto explicit public fields, including nested values. The
Swagger compiler plugin reads the response classes. A TypeScript return type
alone cannot remove private fields from a runtime object.

## OpenAPI

The HTTP bootstrap and the offline exporter share `setupApiRouting` and
`createOpenApiDocument`. Both use the Nest Swagger compiler plugin. OpenAPI
documents successful responses only. The exception filter still uses the error
DTO and codes in `src/common/http`.

Bearer authentication is the default. `@Public()` documents anonymous access.
`@Public('cookie')` documents the refresh cookie and still bypasses the bearer
guard. The refresh handler and service must validate that cookie.

## Configuration

- Development precedence is `process.env > .env`. At startup with
  `NODE_ENV=production` only process settings are read.
- `environment.loader.ts` is the only component that reads env files.
- HTTP and background entrypoints load the environment before startup. The
  background entrypoint then selects the role and jobs.
- `InfrastructureModule` provides logging, context, Prisma, cache and BullMQ for
  all roles. Inject `EnvConfigService` and read typed, immutable sections such
  as `config.http.port` and `config.redis.host`.
- Runtime, Redis and database settings are validated when the service starts.
  HTTP setup, the auth provider and the storage adapter each read their own
  section at startup. The first read validates and caches that section. When
  adding a required section, read it before the process signals readiness. Nest
  preview skips the factory. Prisma CLI and seed reuse the database schema.
- Production secrets must be injected by the deployment environment and must not
  be committed or baked into the application image.

## Request context

Inject `RequestContextService` from `@common/request-context` for diagnostics
and audit metadata. Middleware records the request ID, client IP, method and
path without the query string. The authentication guard adds a snapshot of the
verified user's ID, login, session, roles and effective actions. `getUser()` is
optional and `getContext()` returns `undefined` outside an active context. Use
`@CurrentUser()` and explicit service arguments for ownership and access checks.

Keep headers, bodies, tokens and Express objects out of CLS. Pino reads only the
user ID and job metadata from CLS. Workers start a fresh context per attempt.
Pass required identifiers explicitly in queue payloads.

## Redis cache

Inject `CacheService` from `@infra/cache/cache.service`. Call
`set(key, value, ttlMs)` with a string and a positive integer TTL in
milliseconds. `get(key)` returns a string or `null` on a miss. Use `delete(key)`
to invalidate one entry. Connection and command errors propagate to callers. No
responses are cached automatically.

The cache uses the same Redis server as BullMQ with a separate connection,
bounded command timeouts and the `starter:cache:` key prefix. Include the tenant
or user in keys for scoped data. Both workloads share memory under `noeviction`.
Monitor capacity because a full instance can reject queue writes.
