# Starter API

NestJS modular monolith with separate API and background entrypoints.

## Setup

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm check
```

Run both commands from the monorepo root. Prisma Client and the OpenAPI export
can be generated without API runtime configuration or services. Run
`pnpm exec turbo run openapi:generate --filter=@starter/api` to write the schema
to `apps/api/.generated/openapi.json`, or `pnpm api:generate` to also refresh
the SDK. The exporter uses Nest preview mode with the runtime routing and
Swagger configuration. It never starts HTTP or loads environment files.

Prisma generation and validation use `prisma.generate.config.ts` with only the
schema path. Database commands use `prisma.config.ts`. Installation does not
generate the client. If you use a direct `start:*` command before running a
Turbo task, run `pnpm generate` first to build the workspace packages and
generate Prisma Client.

The PostgreSQL 18 baseline includes users, sessions, one-time tokens, roles,
permissions, action grants, role permissions, user assignments, overrides,
customers, personal files and audit events. Deploy it only into an empty
database. It replaces the previous starter migration.

## Local infrastructure

Copy `.env.example` to `.env` in this directory and configure the local
services. Run `pnpm infra:up` and `pnpm infra:down` from the repository root.
Compose reads `apps/api/.env`. Process variables take precedence. The project
name defaults to `starter`. Set `COMPOSE_PROJECT_NAME` to the previous name to
reuse existing volumes. The file pins these releases.

| Service    | Image                  |
| ---------- | ---------------------- |
| PostgreSQL | `postgres:18.6-alpine` |
| Redis      | `redis:8.10.3-alpine`  |
| S3 storage | `rustfs/rustfs:1.0.4`  |

All local Compose ports bind to `127.0.0.1`. Express ignores forwarded client
addresses by default. If deployed behind a reverse proxy, configure trusted
proxy addresses for that environment before relying on client IP rate limits.

Before using BullMQ 6 with an existing v5 queue, review the
[scheduler migration](docs/queue-architecture.md#existing-bullmq-5-queues).
Redis uses AOF persistence and `maxmemory-policy=noeviction` as required for
queue data. Its health check authenticates through `REDISCLI_AUTH`.

RustFS replaces the previous object-storage service while the API keeps its
generic S3 adapter. It provides the S3 API on port 9000 and Console on port
9001; see the
[Docker guide](https://docs.rustfs.com/en/installation/container/docker) and
[1.0.4 release](https://github.com/rustfs/rustfs/releases/tag/1.0.4).

The example environment assumes the API runs on the host: `S3_ENDPOINT` and
`S3_PUBLIC_ENDPOINT` both use `http://localhost:9000`. If the API later runs
inside Compose, use `http://rustfs:9000` for `S3_ENDPOINT` and keep
`S3_PUBLIC_ENDPOINT` reachable by the browser. Adjust both when changing the
published API port.

Configure `RUSTFS_ACCESS_KEY` and `RUSTFS_SECRET_KEY` for Console
administration. Create the `S3_BUCKET` bucket and a separate application key
with bucket-scoped permissions matching `S3_ACCESS_KEY` and `S3_SECRET_KEY`.
Bucket/key provisioning is not automatic. The example credentials are local
placeholders.

RustFS uses a new `rustfs_data` volume. Existing object-storage volumes are not
reused, deleted, or migrated; copy existing objects through S3 before switching
an environment that already contains data. The PostgreSQL and Redis volume names
and mount paths remain unchanged. Live API/service verification subsequently
passed; see the [verification record](docs/verification.md) for checks, local
provisioning, and limits. No database migrations were run by the agent.

## Development

```bash
pnpm dev
BACKGROUND_ROLE=worker BACKGROUND_JOBS=files,maintenance pnpm dev:background
BACKGROUND_ROLE=scheduler BACKGROUND_JOBS=files,maintenance pnpm dev:background
```

Run these commands from the monorepo root. An empty or missing `BACKGROUND_JOBS`
starts the registered jobs for the selected role. Use `files,maintenance` for
both domains. The maintenance worker and HTTP process must use the same
`SESSION_IDLE_TTL`. See
[retention settings](docs/queue-architecture.md#maintenance). All roles require
Redis and PostgreSQL. HTTP and the files worker also require S3 settings. Only
HTTP needs JWT, port and CORS settings. HTTP parses JSON and URL-encoded
requests up to `HTTP_BODY_LIMIT` (default `5mb`). Redis must respond to the
cache startup check before a process becomes ready. Runtime configuration lives
in `apps/api`.

When Swagger is enabled, UI is available at `http://localhost:3000/swagger`. All
API routes use the `/api` prefix.

## API Domains

- `auth` — login, one-time links, server-side sessions and refresh cookies.
- `users` and `access` — employee lifecycle, protected admin membership, roles,
  permissions, overrides and effective access.
- `customers` — scoped records, assignment, history and statistics.
- `audit` — transactional events, filtered history, exports and retention.
- `files` — presigned uploads/downloads, ownership and asynchronous cleanup.

## Quality

```bash
pnpm typecheck --filter=@starter/api
pnpm lint
pnpm build
```

The root Turbo commands generate Prisma Client before API checks and builds. App
scripts invoke tools directly; `pnpm --filter ./apps/api run typecheck` checks
existing sources without generating files. `tsconfig.json` covers API sources
and tooling configuration; Nest uses `tsconfig.build.json` so production
entrypoints remain `dist/main.js` and `dist/background.js`. OpenAPI export uses
`tsconfig.openapi.json` and keeps its separate `.generated/nest` output.

Run `pnpm format` or `pnpm format:check` from the root; formatting is not an app
task. Database commands use the `db:*` prefix (`db:generate`, `db:migrate`,
`db:deploy`, `db:studio`, `db:validate`, `db:reset`).

The root [Oxlint config](../../.oxlintrc.json) defines the API's Node
environment and excludes generated code.

## Administrator seed

After applying migrations to the intended database, set `SEED_ADMIN_LOGIN` (3–50
characters), `SEED_ADMIN_EMAIL`, `SEED_ADMIN_FIRST_NAME`, `SEED_ADMIN_LAST_NAME`
and `SEED_ADMIN_PASSWORD` (15 to 128 characters, hashed with Argon2id) in the
process environment. Run `pnpm db:seed` from the repository root. Remove the
credentials from the environment afterwards.

The [seed](seed.ts) creates the admin and default manager roles and grants
permanent admin membership only to a newly inserted account. A login or email
collision leaves that account untouched. Setup, dev startup and CI never run the
seed. Provision a second active administrator and document a recovery procedure
before deployment.

Set `WEB_ORIGIN` to the browser origin without a trailing slash. Use HTTPS in
production. Only trusted administrators should deliver activation and reset
links to verified employees. The API returns each link once. The defaults are 24
hours for activation and 30 minutes for reset.

Database commands and runtime use the same configuration precedence. Check the
target before any database operation. Inject `NODE_ENV=production` and all
required settings in deployment. This skips `.env`, including for Prisma CLI and
seed. In development process variables override `.env`. Generation and schema
validation use a separate config without a datasource.

## Architecture

- [Application architecture](docs/architecture.md)
- [Queue architecture](docs/queue-architecture.md)
- [Auth and files flows](docs/auth-files.md)
