# NestJS + React starter

Node 24, pnpm (version in `package.json`), Turborepo. Run commands from the repo
root. When working from the root, also follow the instructions for the areas you
touch.

- `apps/api/AGENTS.md` covers NestJS, Prisma, background jobs and HTTP
  contracts.
- `apps/web/AGENTS.md` covers React, routing, state and UI.
- `packages/api-client` exports the SDK and types through `@starter/api-client`.
  Keep application code out of this package.

## Boundaries

- Preserve staged and unstaged work. Ask before going outside the task or
  working around a project rule. Report any unrequested changes.
- Get explicit approval for new dependencies and public contract changes.
- Add tests only on explicit request. In the API, this also applies to editing
  tests.
- Keep TypeScript strict and line endings LF. Configure Prettier and Oxlint at
  the root only (`.prettierrc`, `.prettierignore`, `.oxlintrc.json`). Put
  package rules in root `overrides`. List each affected plugin in the override.
- Edit sources, never generated Prisma, OpenAPI, SDK or route tree files.

## Verification

For a clean checkout, follow CI from the root with
`pnpm install --frozen-lockfile --ignore-scripts` and `pnpm check`. Respect
installation approvals. The check runs Prettier, lint, type checking and both
builds. Turbo runs the generators. Use `pnpm generate` to prepare the IDE
without building. Keep all four generated outputs out of Git.

Use root scripts so Turbo runs generation dependencies. Verify isolation before
running tasks that bootstrap Nest or access services. For one app, use
`pnpm typecheck --filter=@starter/web` and `pnpm lint --filter=@starter/web`
(substitute `@starter/api` for backend work). Use `pnpm build` for build
changes. For Markdown alone, use `pnpm exec prettier --check <changed-files>`.

For API changes that affect clients, check that
`apps/api/src/generate-openapi.ts` writes the file expected by
`packages/api-client/openapi-ts.config.ts` and Turbo. Run `pnpm api:generate`,
verify the changed paths and types in the SDK, update web callers and run
`pnpm typecheck` across the workspace.

Review the diff and report actual checks, failures and any unverified behavior.
If a check is blocked, finish independent checks and explain the blocker.

## Git

Commit only when explicitly told to commit. Push only when separately requested.
Use Conventional Commits, one reason per commit. Each commit must pass
`pnpm format:check`, `pnpm lint`, `pnpm typecheck` and applicable tests. No
workspace test script is currently defined. Report missing coverage.
