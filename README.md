# NestJS React Starter

NestJS API, React web app and generated TypeScript SDK in a pnpm workspace.

## Clean checkout

Use the Node version in [`.node-version`](.node-version) and the pnpm version in
[`package.json`](package.json). Run from the repository root.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm check
```

The first install needs access to the npm registry unless the store and package
metadata are already cached. The check generates Prisma Client, OpenAPI, the SDK
and the route tree. It requires no `.env`, databases, storage, containers or
running API. All four generated outputs are ignored by Git.

For development, `pnpm generate` prepares the editor without a full check. Start
web alone with `pnpm dev --filter=@starter/web`. For sign-in and uploads, follow
the [API setup](apps/api/README.md) and run `pnpm dev` instead.

## Source baseline

| Application | Source Git commit                          |
| ----------- | ------------------------------------------ |
| API         | `506f07c8246bddc7556340d128e0897bc418161b` |
| Web         | `ebde7b0e077de05b872737496e4c57380d53f5b4` |

Both source worktrees were clean at initial inspection. Keep them intact as the
reference and fallback while building the monorepo in this directory.

## Layout

```text
apps/
  api/         # NestJS API
  web/         # React frontend
packages/
  api-client/  # OpenAPI SDK for bundled frontend apps
```

The NestJS API owns the OpenAPI contract. Frontends consume generated types and
operations through `@starter/api-client`.

Package-manager and task configuration may need small compatibility adjustments.
Record each adjustment separately from application logic changes.

## Workspace configuration

See the [architecture log](docs/architecture.md) for decisions and planned work.

The root owns workspace orchestration and shared tooling policy. Each app owns
its framework configuration and commands. Private workspace packages live under
`packages/`.

| Location                                                                 | Responsibility                                                                         |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `package.json`, `pnpm-workspace.yaml`, `.node-version`                   | Workspace commands, Node and pnpm versions, installation policy and dependency catalog |
| `turbo.json`                                                             | Common `dev`, `build`, `lint`, and `typecheck` tasks                                   |
| `.prettierrc`, `.prettierignore`, `.oxlintrc.json`                       | Shared formatting and lint baseline                                                    |
| `.editorconfig`, `.gitattributes`, `.vscode/`                            | Editor settings and LF line endings                                                    |
| `.gitignore`                                                             | Dependency, build, generated-code, and local environment exclusions                    |
| `tsconfig.base.json`                                                     | Shared strict TypeScript rules; module formats and aliases stay app-specific           |
| `apps/api/turbo.json`, `apps/web/turbo.json`                             | App-specific generation dependencies, cache outputs, and environment handling          |
| `apps/api/tsconfig.json`, `tsconfig.build.json`, `tsconfig.openapi.json` | API/tooling type checks, production compilation, and offline OpenAPI compilation       |
| `apps/web/tsconfig*.json`, `vite.config.ts`                              | Browser/tooling type checks and Vite                                                   |
| `packages/api-client/openapi-ts.config.ts`                               | SDK generation from the NestJS OpenAPI export                                          |

App scripts run their tools directly. Use root commands with `--filter` when
generation dependencies must run first, including on a fresh checkout:

```sh
pnpm dev --filter=@starter/web
pnpm build --filter=@starter/api
pnpm typecheck --filter=@starter/web
```

Direct commands such as `pnpm --filter @starter/web dev` intentionally bypass
Turbo; generate prerequisites first. Keep environment files local to each app.
API startup, background roles, Swagger, frontend routing, and application module
layouts retain their existing behavior.

Formatting is owned by the root: `pnpm format` and `pnpm format:check` use the
single root Prettier installation and configuration. Oxlint and its type-aware
companion are also installed only at the root, alongside Prettier and Turbo.
Generated code and database migrations are excluded from formatting. Prettier
does not reorder imports.

All packages use the root `.oxlintrc.json`. Its overrides define the Node and
browser environments, React and accessibility rules, and import boundaries. Each
package runs Oxlint on its own sources and tooling configuration.

Run `pnpm lint` for all workspace projects, or `pnpm lint --filter=@starter/web`
for the web app. The SDK uses the root Oxlint config directly.

Use exact versions for external dependencies and `workspace:*` for workspace
packages. TypeScript, Node types and Axios share the default catalog in
`pnpm-workspace.yaml`. Each consumer declares its own `catalog:` dependency.
pnpm checks Node compatibility and stops if installed dependencies are out of
sync. Run `pnpm install --frozen-lockfile --ignore-scripts` after a lockfile
change. Running a package script should never implicitly reinstall dependencies.

## Shared API client

Add `@starter/api-client` as a `workspace:*` dependency in a new bundled
frontend that uses the same API. Import endpoint functions, contract types,
enums, and `createClient` from `@starter/api-client`. Create a client with the
app's Axios instance and API base URL, then pass it to each endpoint as
`{ client }`. The app owns its session and transport configuration.

`pnpm api:generate` runs Prisma Client generation, the offline NestJS OpenAPI
export and Hey API in order. The only SDK input is
`apps/api/.generated/openapi.json`. No API environment files, credentials,
database, storage or running servers are needed after dependency setup.

```sh
pnpm api:generate
pnpm typecheck
```

Run these commands after changing a DTO, controller or public enum while a dev
server is running. Add `@starter/api-client#sdk:generate` as a prerequisite for
Turbo tasks that consume the SDK. Use `pnpm api:generate --force` to bypass the
cache for diagnostics.

## Naming a new project

- Set the repository name in the root `package.json` (currently `starter`).
  Private package names such as `@starter/api` can stay generic. If you rename
  them, update workspace dependencies, imports, Turbo tasks and filters
  together.
- Set `COMPOSE_PROJECT_NAME` in `apps/api/.env` to choose the Docker resource
  namespace. The default is `starter`; container names are derived by Compose.
  Changing this namespace does not rename existing volumes or move their data.
- Database and bucket defaults are generic (`app` and `files`). Override
  `DATABASE_NAME` and `S3_BUCKET` in the API environment when needed.
- Swagger's display title is in `apps/api/src/app/api/api.setup.ts`.
- Frontend branding is in `apps/web/index.html`,
  `apps/web/src/app/layouts/AppBrand.tsx`, and
  `apps/web/src/modules/auth/pages/LoginPage.tsx`. Browser storage keys use the
  generic `starter` prefix.

## Technology versions

The starter uses TypeScript 6, NestJS 12, Prisma 7, React 19 and Vite 8. Check
the [catalog](pnpm-workspace.yaml) and the [API](apps/api/package.json),
[web](apps/web/package.json) and [SDK](packages/api-client/package.json)
manifests for exact versions. Review major upgrades separately from structural
changes and verify the affected packages together.

## Continuous integration

[GitHub Actions](.github/workflows/ci.yml) runs the clean checkout commands on
pull requests and pushes to `master`. It caches the pnpm store and uses a single
Turbo graph for checks and builds. The job fails if installation or generation
changes tracked files or leaves unexpected untracked files.

The workflow does not migrate databases, publish packages or deploy
applications. Configure deployment separately for the target environment.

## Compatibility checkpoints

- Use the root `.node-version` for development and CI. The root `package.json`
  defines the supported Node range and pins pnpm through `packageManager`.
- Turbo generates Prisma Client for API tasks that need it. Before a direct Nest
  start on a fresh checkout, run `pnpm --filter @starter/api db:generate`.
- Web declares Ant Design Icons directly for pnpm's strict dependency layout.
- Preserve each application's working-directory assumptions and local
  environment loading. Keep backend and frontend compiler/module configurations
  separate.

## Workspace commands

Run from the repository root:

```sh
pnpm dev
pnpm generate
pnpm api:generate
pnpm check
pnpm build
pnpm lint
pnpm typecheck
pnpm format:check
```

`pnpm check` checks formatting, then runs lint, type checking and builds in one
Turbo graph. Each shared prerequisite runs once. `pnpm format` applies the
shared format.

Database commands live in the API package:

```sh
pnpm --filter @starter/api db:generate
pnpm --filter @starter/api db:validate
pnpm --filter @starter/api db:deploy
pnpm --filter @starter/api db:studio
```

`db:migrate` creates/applies development migrations; `db:reset` is destructive.
These commands are manual, never part of install, dev, or CI.

The `db:seed` script invokes Prisma, but
[`prisma.config.ts`](apps/api/prisma.config.ts) has no seed command. A clean
installation does not create an administrator.

API `dev` delegates to the HTTP watch command. Run `pnpm dev:background` for
each role separately as described in the [API guide](apps/api/README.md). Copy
`apps/api/.env.example` to `apps/api/.env` and configure it before running
`pnpm infra:up`. Use `pnpm infra:down` to stop the local infrastructure.

`dev` is persistent and uncached. Turbo caches generation, builds, lint, and
type checks locally. App task dependencies preserve the Prisma → OpenAPI → SDK
generation chain and TanStack route generation. The Oxlint configuration affects
only lint. Web builds include `NODE_ENV`, `VITE_*` and Vite's production
environment files in their cache keys. Production compilation preserves
`apps/api/dist/main.js` and `apps/api/dist/background.js`.

To inspect the task graph without running application commands:

```sh
pnpm exec turbo run dev build lint typecheck --dry=json
```

## API template scope

- Retain auth, role guards, file uploads/downloads, ownership, checksums,
  validation, two-phase deletion, and file cleanup workers/schedulers.
- Remove contracts, clients, organizations, affiliates, parties, sales managers,
  directories, document templates, document rendering, and Gotenberg.
- Retain PostgreSQL/Prisma, S3, and BullMQ/Redis for file cleanup. Remove the
  unused cache layer and standalone Redis connection.
- Use `USER` and `ADMIN` roles; the default is `USER`. Remove business
  relationships and the system-generated-file machinery from the schema and file
  service.
- Remove unused helpers, dependencies, business docs, the project-specific
  initial account SQL script, and the Gotenberg service from the copied Compose
  file.
- Declare the existing logger's `colorette` dependency directly at the already
  resolved `2.0.20` version rather than depending on transitive hoisting.
- The API package is named `@starter/api`. `file-job.contracts.ts` defines queue
  payload contracts.

This is a fresh-project schema. Existing databases need a separate migration
plan.

Cleanup verification passed: Prisma client generation and schema validation,
TypeScript 6 checking without emit, lint without autofix, Turbo dry-run
assertions, and `git diff --check`. In-memory assertions cover file ownership,
repeated deletion, concurrent state changes, missing/unavailable storage,
cleanup retries, file-only background selection, generic roles, and
configuration validation without Gotenberg. These use mocked persistence and
storage, not live services.

API build, HTTP/background startup, and live PostgreSQL/Redis/RustFS integration
passed the [pre-frontend verification gate](apps/api/docs/verification.md).
Frontend setup, retained behavior, and verification are documented in
[apps/web/README.md](apps/web/README.md). Start both apps with `pnpm dev` after
configuring the API environment and local infrastructure.

Production container packaging and deployment depend on the target environment.
