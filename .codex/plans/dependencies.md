# Library review and developer tooling

[CRM brief](README.md) · [Implementation stages](roadmap.md)

Keep the existing stack. Add the packages below with their first consumers. No
immediate removals. These are exact candidates checked against npm metadata,
[pnpm settings](../../pnpm-workspace.yaml), [lockfile](../../pnpm-lock.yaml),
[API](../../apps/api/package.json), [web](../../apps/web/package.json) and
[root](../../package.json) manifests. They have not been installed or run
together. Get explicit approval for dependency changes and review the lockfile
diff.

## Add by stage

| Stage | Package and candidate version                                                       | Workspace           | Use                                          |
| ----- | ----------------------------------------------------------------------------------- | ------------------- | -------------------------------------------- |
| 1     | `knip@6.57.0`, `lefthook@2.3.3`                                                     | Root dev            | Audit unused code and run local checks       |
| 2     | `argon2@0.45.3`                                                                     | API runtime         | Argon2id for new credentials and upgrades    |
| 3–4   | `@casl/ability@7.1.4`                                                               | API and web runtime | One catalog version for both consumers       |
| 3     | `@casl/prisma@2.2.1`                                                                | API runtime         | Scope Prisma reads and writes                |
| 4     | `@casl/react@7.1.1`                                                                 | Web runtime         | Ability context, reactive controls and hooks |
| 4     | `@tanstack/react-query-devtools@5.108.7`, `@tanstack/react-router-devtools@1.167.5` | Web dev             | Inspect scoped cache and routing locally     |
| 7     | `react-day-picker@10.0.3`, `date-fns@4.4.0`                                         | Web runtime         | shadcn Date Picker for creation dates        |

**Compatibility.** The CASL adapters accept the proposed ability version, Prisma
7.10.1 and React 19.3.1 respectively. Router Devtools matches Router 1.171.0 and
locked router-core 1.172.0. Query Devtools 5.108.9 requires Query ^5.108.9.
Choose 5.108.7 to match the installed line. Recheck published peers and engine
ranges before install. Avoid unrelated upgrades or peer overrides.

## Verify integration before expanding use

1. **Hooks and static analysis.** Configure
   [Knip by workspace](https://knip.dev/features/monorepos-and-workspaces). Run
   after generation. Check API, background, seed, OpenAPI, Prisma config, web
   routes, tooling and SDK exports. Verify dynamic entry points before treating
   a finding as dead code. Review the baseline before making it a CI
   requirement. Keep the existing `pnpm check` gate.
2. **Git hooks.** Use
   [Lefthook installation](https://lefthook.dev/usage/commands/install/)
   explicitly on developer machines with `pnpm exec lefthook install` after
   reviewing existing hooks. CI installs with scripts disabled. Use read-only
   staged formatting and lint checks on pre-commit and root typecheck on
   pre-push. Verify partially staged files stay intact. Never auto-stage fixes.
   Full repository checks still apply to commits.
3. **Passwords.** Centralize
   [node-argon2](https://github.com/ranisalt/node-argon2) in
   [PasswordService](../../apps/api/src/modules/auth/password.service.ts). Use
   Argon2id and benchmark memory and latency at concurrent login volume. Start
   at or above
   [OWASP’s minimum](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
   of 19 MiB, two iterations and parallelism one. Verify hashing and
   verification on Node 24 in each target image after the
   [script-free CI install](../../.github/workflows/ci.yml). Review any required
   native build permission individually.
4. **Legacy hashes.** Retain bcrypt verification with the current 72 UTF-8 byte
   limit for bcrypt only. Keep the existing login input compatible. Apply a
   common new-password policy to activation, reset and bootstrap. After
   successful legacy verification, update only if the hash and ACTIVE state
   still match. A concurrent reset wins and prevents session creation. Use a
   release capable of reading both formats before writing Argon2id on a deployed
   installation. Old bcrypt-only code cannot serve as a rollback once new hashes
   exist.
5. **Prisma.** The [generator](../../apps/api/prisma/schema.prisma) emits
   CommonJS to a custom path. Use generated types and the
   [CASL Prisma runtime integration](https://raw.githubusercontent.com/stalniy/casl/master/packages/casl-prisma/README.md)
   for that generator. Keep
   [PrismaService](../../apps/api/src/infrastructure/database/prisma.service.ts)
   responsible for one connection lifecycle. Use the client returned by
   extending it with `createCaslExtension` for scoped queries and transactions.
   Confirm a denied condition cannot become an unfiltered query. Check counts,
   groupings, updates, interactive transactions and offline OpenAPI generation
   before adopting it across modules.
6. **React.** Use
   [CASL React](https://raw.githubusercontent.com/stalniy/casl/master/packages/casl-react/README.md)
   with one ability per current access snapshot. Route guards and
   `AbilityProvider` use the same instance. Compose `useAbility` or `Can` with
   existing guards. Use the proposed `usePermissions()` hook only for shared
   domain checks. Keep the
   [Query](https://tanstack.com/query/latest/docs/framework/react/devtools) and
   [Router](https://tanstack.com/router/latest/docs/framework/react/devtools)
   panels opt-in in development. Verify production chunks exclude them and keep
   one-time credentials out of cache and diagnostics.
7. **Dates.** Follow the
   [shadcn Date Picker](https://ui.shadcn.com/docs/components/base/date-picker)
   composition for the
   [configured base-nova style](../../apps/web/components.json). Add Calendar
   and [Popover](https://ui.shadcn.com/docs/components/base/popover) under
   `shared/ui`. Compose them with the existing Button in the Customers filter.
   Reuse the installed Base UI, Lucide and
   [local cn helper](../../apps/web/src/shared/lib/css.utils.ts). The
   [Calendar registry](https://ui.shadcn.com/r/styles/base-nova/calendar.json)
   uses `react-day-picker` and `date-fns`. Pin the reviewed versions above once
   approved. Check the registry diff and installed types before use.

   Preserve the project's [Button](../../apps/web/src/shared/ui/button.tsx) and
   [theme](../../apps/web/src/app/styles/theme.css). The registry imports
   `buttonVariants`, which is private here. Adapt calendar navigation to the
   existing Button variants, sizes and color tokens. Avoid overwriting shared
   components or installing a second calendar package. Use the existing Russian
   UI locale for date labels and accessible controls.

## Keep, remove and defer

- Keep NestJS, Prisma with PostgreSQL, JWT, Zod, Pino, Redis, BullMQ and
  existing S3 clients. Keep Nest Swagger → Hey API → `@starter/api-client`. Keep
  React, TanStack Query, Router and Table 9, Zustand, React Hook Form, full Zod,
  Base UI, Tailwind, shared shadcn components and Sonner.
- Remove `bcrypt`, `@types/bcrypt` and the bcrypt build allowance together only
  after verifying no legacy hashes or fallback readers remain and the rollback
  window closes. Remove obsolete mock code in stage 7 after both consumers
  switch. It is local code, not an npm dependency.
- Review `ts-loader`, direct `pg` and `@types/pg` with Knip and a clean build
  before proposing removal. Keep `@nestjs/schematics` and `tsconfig-paths`
  referenced by Nest and ts-node configuration. Keep `pino-pretty`,
  `usehooks-ts` and `vite-plugin-compression2` with current callers.
- Defer additional test runners, charts, virtualization, input masks, i18n, a
  second validation stack and generated Query wrappers. No automated tests or
  new services are part of this plan.
