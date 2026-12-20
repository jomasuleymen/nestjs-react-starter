> Export snapshot. Use the [current local plan](../.codex/plans/roadmap.md) for
> implementation.

Build a single-company CRM starter in eight stages. Admin → Users is the
reference workflow. Managers work with persistent customer records. This is an
implementation proposal. No source changes, migrations or runtime checks have
run.

**How to use this roadmap.** Each stage lists the outcome, dependencies,
affected sources and checks. Paths are relative to the repository. API means
`apps/api/src`, Web means `apps/web/src`. New module and route names are
proposals. Keep the [CRM brief](../.codex/plans/README.md) and
[12-table database design](../.codex/plans/database.md) as the decision record.

# Delivery sequence

**Build order.** Start with schema and identity, then implement authorization
and update every consumer of the new contract. Build Users before role
configuration, using the same access services. Customers can proceed after the
access contract and employee lookup are stable. Finish with the audit interface,
file regression checks and a full walkthrough.

**Release boundary.** Stages 1–4 form a coordinated foundation. Keep the
existing public response until the stage 4 switch. Deliver NestJS, the
regenerated SDK and React in one release. Do not release partially wired account
flows, a client expecting the old role, or a management API without
authorization and audit.

**First working check.** Use an isolated admin and two synthetic managers. Sign
in, read the current profile, grant and revoke an action without changing the
role name, then confirm the API and navigation reflect the new access. Use the
same identities for later checks.

# 1. Prepare the PostgreSQL schema

**Depends on** the existing Prisma models and the agreed database design. Review
repository instructions and the working tree. Confirm the installed toolchain
and establish a baseline before editing.

**Sources.** `apps/api/prisma/models/{user,session,file}.prisma`,
`apps/api/prisma/schema.prisma`, `apps/api/seed.ts` and proposed models for
tokens, access, audit and customers. Review existing migration history without
editing it.

**Work.** Extend users and sessions. Keep the file model. Add nine tables with
the agreed foreign keys, composite keys and indexes. Keep existing UUIDs.
Support pending accounts without a password and reject missing credentials for
active login. Update seed and affected callers in step with schema changes. Keep
the legacy database role available for transition.

**Data transition.** Require profile data for new employees. Backfill real
accounts only through a separately authorized migration process. Check
normalized username, email and employee number conflicts, old timestamp
semantics, existing session deadlines and admin mappings before enforcing final
constraints. Do not invent profile values or automatically elevate legacy users.

**Done when** Prisma validation and client generation succeed, the API
typechecks and every schema change has a migration dependency recorded. On a
prepared database, verify duplicate identifiers fail, multiple roles are
possible and duplicating a user-role pair fails. Confirm seeded admin access and
re-running bootstrap cannot promote an existing employee.

# 2. Implement account and session lifecycles

**Depends on** stage 1. Introduce the small transactional audit writer now so
the first account changes have history. Stage 3 completes access auditing. Stage
8 exposes audit search and retention.

**Sources.** API
`modules/auth/{auth.service,auth-session.service,auth-token.service,password.service,auth.controller,auth.module}.ts`,
`modules/auth/dto/`, new `modules/audit/`,
`infrastructure/config/sections/auth.config.ts`,
`infrastructure/config/config.service.ts`, `apps/api/.env.example` and
`apps/api/turbo.json`. Web `routes/(auth)/`, `modules/auth/features/` and
`shared/api/http/`.

**Work.** Preserve username and password login and the refresh cookie flow.
Support pending, active, blocked and deactivated accounts. Provide single-use
activation and password reset forms. Issue links only through authorized admin
flows. Store digests, replace on reissue and consume atomically on submission.
Revoke sessions and outstanding links on blocking, deactivation and completed
reset. Preserve a reason for sensitive actions.

**Session rules.** Track user activity separately from automatic refreshes.
Check idle and absolute limits on the server before allowing an operation. An
activity update cannot revive an expired session. Keep existing cross-tab
synchronization. Validate new durations and explicitly pass configuration
through Turbo.

**Done when** valid credentials work only for active accounts, opening a link
does not consume it, two simultaneous submissions yield one success, and
expired, replaced and wrong-purpose links fail. Verify a blocked user stays
signed out after unblocking. Check idle, absolute and background-only activity
independently. No raw token, password or signed link appears in audit or error
output.

# 3. Resolve access and record audit events

**Depends on** stages 1–2. Build the policy and service boundaries first.
Connect the externally visible auth response in stage 4.

**Sources.** API `api.module.ts`, `modules/auth/guards/`,
`modules/auth/decorators/`, `modules/auth/auth.types.ts`,
`common/request-context/request-context.types.ts`, new `modules/access/` and
`modules/audit/`. Review the error projection in
`app/api/errors/api-exception.filter.ts`.

**Work.** Define action keys and scoped actions once. Resolve active roles,
ignore expired assignments and apply exact user overrides. Inherit removes the
exception. One protected ADMIN grants all supported actions. Keep
authentication, last-admin protection, input validation and audit checks active.
Reject unknown actions. Use the existing role guard for admin management and
typed action checks for business operations.

**Audit.** Keep successful writes and their audit rows in one transaction.
Record failed security operations separately. Enforce reasons on sensitive
mutations. Store only approved changes. Serialize concurrent operations that
could remove the final active admin. Restrict changes to roles, permissions and
overrides to admins.

**Done when** an Own override narrows All, Deny wins over multiple regular
roles, expiration restores current grants and a removed role no longer
contributes access. Verify simultaneous demotion and account blocking cannot
leave zero active admins. A failed audit write rolls back the corresponding
business change.

# 4. Switch the API, SDK and React together

**Depends on** stage 3. This is the public contract change. Prepare the server,
generated client and consumers before enabling the new response.

**Sources.** API `modules/auth/dto/auth-response.dto.ts`,
`modules/auth/auth.controller.ts`, `app/api/api.setup.ts` and
`generate-openapi.ts`. Check `packages/api-client/openapi-ts.config.ts` and
`packages/api-client/src/index.ts`. Web
`modules/auth/model/{auth.schemas,auth.store,auth.permissions}.ts`,
`components/PermissionGuard.tsx` inside auth,
`modules/auth/pages/PermissionsPage.tsx`, `app/bootstrap.ts`,
`routes/_protected/{-access,-templates}.ts`, `-ApplicationLayout.tsx` and
`sidebar.tsx`.

**Work.** Replace `role` directly with `roles` and `effectiveActions` at login
and `/api/auth/me`. Keep the request body unchanged. Preserve operation IDs
where possible. Generate the SDK and update response validation, role labels,
navigation, personal permissions, route loaders and the Workspace summary. Use a
single access evaluator and a small `usePermissions()` hook. Compose
capabilities at route boundaries so feature modules do not import one another.

**Done when** no active caller reads the legacy single role, no static role map
decides access and the new SDK type matches both responses. Verify a
permissions-only change clears stale scoped queries and rechecks routes on
profile refresh. Verify a guest, a manager and an admin through direct links and
navigation. Confirm a stale tab can reload safely. Inventory any other API
clients before release.

# 5. Deliver Admin → Users end to end

**Depends on** stage 4. A working employee account must be possible before the
full role editor exists. Use the access service to list and assign existing
roles. Stage 6 adds management of the catalog and the full override editor.

**Sources.** New API `modules/users/` with controller, service and DTOs.
Register in `api.module.ts`. New Web `modules/users/` and
`routes/_protected/admin/users/`. Compose session, access and history views at
route level. Reuse `shared/ui`, `shared/forms`, `app/query.client.ts` and the
existing Customers form and table patterns.

**Work.** Implement validated server filters, sort and pagination without
counting multi-role users twice. Build the create dialog and
`/admin/users/$userId` with linkable Profile, Access, Sessions and History tabs.
Show the activation link once. Support employee edits, role assignments, status
changes, password reset issuance, session revocation and a restricted employee
timeline. Preserve search and page on return. Keep failed submissions editable.

**Done when** an admin creates and activates an employee, edits the profile,
reissues a reset link, sees the correct roles and revokes a session. Duplicate
login and email produce field errors. Blocking terminates access and
deactivation preserves history. A regular employee cannot load admin data via
the page, a direct URL or an API call. Verify status and role filters when an
employee holds two roles.

# 6. Complete role and permission management

**Depends on** stages 3–5. Use the access evaluator from stage 3 for both the
preview and enforcement.

**Sources.** API `modules/access/` and `modules/users/` integration. New Web
`modules/access/`, admin role and permission routes under
`routes/_protected/admin/`, plus the Users Access tab. Keep
`modules/auth/pages/PermissionsPage.tsx` for the signed-in employee’s own
access.

**Work.** Let admins create and edit named permissions from developer-defined
actions, group them into roles and assign several roles to employees. Add
expiry, exact Own or All limits, Allow, Deny and Inherit where applicable. Show
sources of access, the effect of changes, expected access after expiration and
the impact of editing a shared permission. Protect the ADMIN definition.

**Done when** a custom role grants access without source edits, overlapping
grants resolve correctly and an override changes only one action. Confirm
reasons are required for sensitive changes. Verify the last-admin rule, rollback
on invalid assignments and a newly assigned admin’s effective access. Recheck an
open employee session after permission changes.

# 7. Replace the Customers mock

**Depends on** stage 4 and the employee lookup from stage 5. Verify the default
manager grants with stage 6. Keep Customers separate from file uploads.

**Sources.** New API `modules/customers/` and `api.module.ts`. Web
`modules/customers/api/{customers.api,customers.queries,customers.mutations}.ts`,
`model/`, `components/`, `features/`, `pages/`, `routes/_protected/customers/`,
`workspace.tsx` and `-CustomerSummary.tsx`. Check `apps/web/README.md` for
references to the mock.

**Work.** Replace the per-session data map with SDK operations and forward
cancellation. Keep the `items`, `total`, `counts` shape. Review mock-specific
network settings. Apply scope and filters on the server. Default ownership to
the creator. Require explicit permission for transfers and deletion. Update
detail caches and invalidate related lists, counts and history. Remove obsolete
demo labels and mock-only imports once no real caller depends on them.

**Done when** records survive reload and sign-in. Manager A sees and edits only
assigned customers. Manager B cannot retrieve them by ID or infer them from
counts. An admin transfer immediately changes server access. Mixed authorized
and unauthorized bulk changes commit no rows. Verify duplicate email handling,
status totals, date and assignee filters, stable pagination, archive and
restore, permanent deletion and a matching Workspace summary.

# 8. Finish files, audit and release verification

**Depends on** all previous stages. Keep existing file ownership and separate
HTTP and worker processes. No customer attachments or new storage service are
required.

**Sources.** API `modules/files/`, `modules/audit/`, `modules/auth/`,
`app/background/background.config.ts`, `background.module.ts`, configuration and
`apps/api/turbo.json`. Web `modules/files/pages/FilesPage.tsx`,
`modules/files/api/`, new `modules/audit/`, protected audit routes and existing
history tabs. Update `docs/architecture.md` and affected READMEs with decisions,
checks and remaining gaps during implementation.

**Work.** Verify upload, confirmation, download link issuance and cleanup. For
persistent browsing, list the current user’s ready files separately from the
transient upload queue. Implement global audit filters and separate scoped
history views. Register jobs for expired token and session cleanup and category
retention using the existing scheduler and worker pattern. Leave audit deletion
off until a category is configured. Keep business events distinct from storage
retries.

**Done when** users cannot access another employee’s private upload through an
ordinary owner route. Failed upload confirmation can be retried without
duplicating the transfer. Cleanup retries are safe. Audit and timeline
permissions are independent. Timeline data hides security metadata. Scheduled
cleanup affects only eligible records. A permission change or logout never
leaves stale data visible to another user.

# Verification and release

**Run at the owning stage.** From the root, use
`pnpm --filter @starter/api db:validate` and
`pnpm --filter @starter/api db:generate` for Prisma changes. Use
`pnpm api:generate` for contract changes. Verify
`apps/api/.generated/openapi.json` feeds the SDK, inspect exported DTOs and
operation names, then run `pnpm typecheck`. Use filtered lint and type checks
when working within a single app. Never edit generated files.

**Final checks.** Run `pnpm check` and review the diff. For a clean checkout,
follow CI with the approved frozen install and verify generation leaves no
tracked outputs. Exercise keyboard focus, both themes, narrow layouts, loading,
empty and error states. Use synthetic data and isolated PostgreSQL, Redis and
object storage for runtime checks. Record actual evidence separately for static
checks, browser checks and service-backed checks.

**Project limits.** No workspace test script exists. The project requires an
explicit request before adding tests or editing API tests. The scenarios above
are acceptance checks. No new dependency is planned. The repository disallows
raw SQL, running Prisma migrations and database resets. A prepared database and
separately authorized migration process are prerequisites for service-backed
verification.

**Release and rollback.** Confirm old account mappings and ensure an active
admin remains. Check other clients before switching the login response. Deploy
the API and web client together. If access checks fail, stop rollout, preserve
the audit trail and reconcile access changes before reverting the pair. Never
restore a stale administrator mapping. Keep destructive schema cleanup separate
until the rollback window closes.

**Remaining operational risk.** No custom emergency CLI is planned. The adopting
company needs a recovery procedure if every administrator loses access. A
passing build alone cannot validate that procedure or the production data
migration.
