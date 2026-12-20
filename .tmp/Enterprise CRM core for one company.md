> Export snapshot. Use the [current local plan](../.codex/plans/README.md) for
> implementation.

Build an internal CRM starter for one company. Employees sign in with a username
and password. Managers work with customer data. Admin → Users demonstrates
complex CRUD across PostgreSQL, NestJS and React.

# Database proposal

The starter will have 12 PostgreSQL tables, including six for authorization.
Keep the existing file model, extend users and sessions and add nine tables. The
database design covers columns, constraints, indexes, access rules and migration
risks.

[Database design](../.codex/plans/database.md)

# Core requirements

- Give administrators screens and APIs to create roles and permissions, assign
  roles and adjust an individual employee’s access.

- Design user, session and file management together with the access model.
  Specify each field’s purpose, type, constraints, indexes and lifecycle in
  PostgreSQL.

- Make access checks easy to reuse across NestJS, the generated SDK, React
  routes and UI controls.

# Current system

The database stores one ADMIN or USER role per employee. The web app maps both
roles to the same permissions. The API already checks the session and account on
each authenticated request. Files belong to their uploader. These findings come
from code review only.

# Employee onboarding and recovery

**Sign in with username and password only.** Each employee still has a unique,
required corporate email managed by authorized administrators. It is a contact
field. Authentication looks up only the username, including for administrators.

**Keep the existing sign-in contract.** Use the current `login` and `password`
fields, trim and lowercase the login, and preserve existing username validation.
Do not add an email lookup or a second step.

**Proposed transition.** The current `users` table has no email column. Require
email for new accounts, preserve username sign-in during rollout and collect
missing addresses from administrators before enforcing the database requirement
for existing rows. Check for duplicate email addresses. No live account data has
been checked.

**Administrator-generated activation links.** An authorized administrator
creates an employee account and shares a single-use, expiring activation link
through an approved internal channel. The employee sets their own password, then
signs in. This flow requires no mail service.

**Account lifecycle.** PENDING means awaiting activation. Only ACTIVE accounts
can sign in. BLOCKED temporarily suspends access. DEACTIVATED records a
departure and preserves history. Revoke sessions and outstanding links on either
suspension or departure. Review access before a former employee returns.

**Proposed activation rules.** Keep new accounts pending until password setup
succeeds. Reissuing a link invalidates the previous one. Opening the page alone
does not consume the link. Accept the password and consume the link in one
transaction, only for a pending account. Blocked accounts cannot activate. Store
only a token digest and exclude the link from logs.

**Administrator-assisted password recovery.** After verifying the employee’s
identity, an authorized administrator issues a single-use reset link through an
approved internal channel. Recovery needs no email service. Proposed safeguards
include keeping reset tokens separate from activation tokens, accepting resets
only for active accounts and revoking sessions and remaining reset links on
success. See
[OWASP password recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

**Session lifetime.** End the session at the earlier of the idle deadline and a
fixed maximum lifetime. Background refreshes cannot extend either deadline. The
server checks both before allowing access or refresh. Durations remain
configurable.

**Outstanding links only.** Keep at most one activation or password reset link
per employee and purpose. Replace it on reissue, remove it on use or revocation
and clean up expired rows. Audit the events without storing link values.

# Access model

**Developers define actions. Administrators create permissions and roles.** A
permission groups supported actions. For example, “Maintain contacts” can
include `customers.view` and `customers.update`. A role collects permissions.

**Employees can hold multiple roles.** Combine the actions granted by all active
roles. Removing one role leaves any grants from other roles in place. Temporary
assignments can expire.

**Individual exceptions apply to regular employees.** Allow grants an action.
Deny blocks it across all regular roles. Inherit removes the exception. These
rules do not restrict an active administrator.

**Record scope is Own or All.** Own covers records assigned to the employee. All
covers every record of that type in the company. Scope applies per action, so
someone can view all customers and edit only assigned customers. Department
scopes are out of scope.

**Individual overrides set the exact scope.** Across active roles, All wins over
Own for the same action. An individual Allow Own replaces All, even if another
role also grants All. Allow All expands access. Deny blocks the action. Inherit
restores the current role grants. For actions without a record scope, the
choices are Inherit, Allow and Deny.

**Allow and Deny can both expire.** With no deadline, an override stays in
effect until changed. At expiration, use the roles active at that time. Preview
the expected result using known role expirations and flag any increase in
access, such as Deny reverting to All. Later role changes may alter the result.
The API should check expiration during authorization without waiting for
cleanup.

**Six authorization tables.** Use `roles`, `permissions`, `permission_actions`,
`role_permissions`, `user_roles` and `user_action_overrides`. Keep the action
catalog in code. The administrator role needs no explicit grant rows.

**Proposed enforcement.** NestJS validates the session and account before
checking the administrator role or ordinary grants. Reject unknown actions.
React uses effective access through the existing guard and a reusable hook.
Refresh access when roles, permissions or overrides change.

# Administration

**One protected ADMIN role.** Admins can perform every supported action,
including managing other administrators, assigning roles, configuring
permissions and setting employee overrides. Scoped actions give admins All.
There is no separate Super Admin tier or delegation configuration.

**Proposed safeguards.** Keep at least one active admin even during concurrent
changes. Protect the system role from edits and deletion. Restrict access
management to admins. Apply validation, session checks and audit requirements to
everyone.

# Audit history

**Audit security events and all business changes.** Include sign-in successes
and failures, sign-outs, password changes, session revocations, access denials,
account and permission changes, business record creation, updates, transfers and
deletions, exports and file operations. Exclude routine successful views and
searches.

**Require reasons for sensitive operations.** Record every access change.
Require administrators to explain individual override changes or removals, role
permission changes, ADMIN grants or removals, and account blocking. Notes are
optional for routine business role assignments and removals or forced sign-out.

**Separate global audit access from record history.** Authorized reviewers can
inspect the company-wide audit log. Viewing a customer timeline requires both
current access to that record and a matching history permission. Apply both
scopes on every request. A transfer that removes record access also removes
timeline access.

**Limit timeline details.** Show business changes and who made them. Exclude
security metadata, internal administrative reasons and restricted fields.
Proposed actions are `audit.view`, `audit.export` and `customers.history.view`.

**Configure retention by event category.** Set independent periods for security,
administrative and business events. Leave automatic cleanup off for each
category until its period is explicitly configured. The same event expires from
the global log and entity timeline together. The example durations are not
defaults. Proposed implementation uses validated backend settings and scheduled
cleanup in batches.

**Proposed implementation.** Validate reasons in NestJS and prompt in React. For
bulk operations, collect one reason and link it to each affected record.
Scheduled expirations should reference the original grant or restriction. Store
the actor, target, action, time, request ID and approved fields that changed.
Keep credentials, tokens and signed URLs out of audit entries.

**Current system.** Request logging already has access to the user and request
IDs. No audit table exists in the Prisma models. The file API issues signed
download links, so it can record link issuance without claiming the recipient
downloaded the file.

# Admin → Users as the reference module

- Create employees in a dialog opened from the Users list. Give each employee a
  dedicated page with Profile, Access, Sessions and History tabs. Support
  server-side search, role and status filters, sorting and pagination.
  Deactivate accounts to preserve history.

- Show role assignment, exact action overrides, expiration, effective access,
  session revocation and change history in the same workflow. Require reasons
  for sensitive changes and protect the last active admin.

# Customers for managers

- Replace the in-memory customer service with the NestJS API and generated SDK.
  Keep the existing optional `company` text field for display, search and
  sorting.

- By default, managers see details and statistics for customers assigned to
  them. New customers are assigned to the creator. Admins have All scope. Keep
  creator and assignee separate. Files remain independent of customer records.

- Require `customers.assign` for transfers. Own permits transfer only when the
  employee currently holds the record. All permits transfer regardless of the
  current assignee. Ordinary edit access alone cannot change assignments.

- Managers can create customers and edit, archive and restore their assigned
  customers. Permanent deletion and reassignment default to admins. Preserve
  these defaults as configurable role grants.

- Search by name, email, phone or company. Filter by status, assignee or
  creation date. Sort by creation date, name or company and paginate on the
  server. Calculate statistics within access scope after search, assignee and
  date filters, before status filtering and pagination. Validate all selected
  rows before committing a bulk change.

- Show authorized employee actions and a filtered history timeline. Recheck
  access after transfers. Keep the Workspace customer summary consistent with
  the same API.

# Proposed NestJS backend

**Structure.** Keep one NestJS API with six feature modules in
`apps/api/src/modules`. Use the existing Prisma service, global validation,
request context, exception filter, throttling and OpenAPI pipeline. Use BullMQ
for scheduled cleanup in the separate background process. Authorization and
audit writes that must succeed with a change stay in the request transaction.

## Module ownership and routes

All paths below use the existing `/api` prefix. New routes and response shapes
are proposals. Keep existing operation names stable for the generated SDK.

- **auth** owns login, refresh, logout, `/auth/me`, session validation and
  revocation, password setup and password reset. Keep the current username and
  password request, access token and HttpOnly refresh cookie. Put session
  listing and revocation behind authenticated endpoints.

- **users** owns `/users`, employee profiles, activation and reset link
  issuance, account status and administrative session controls. Deactivate
  employees instead of deleting their history. Explicit status changes revoke
  sessions and outstanding links in the same transaction when required.

- **access** owns `/roles`, `/permissions`, the action catalog,
  `/users/{id}/roles`, `/users/{id}/overrides` and effective access. Centralize
  role and override evaluation here. Only an active admin can change access.
  Serialize changes that could leave the company without an active admin,
  including blocking and deactivation.

- **customers** owns `/customers`, `/customers/{id}`, status changes, transfers
  and customer history. The list returns `items`, `total` and `counts`. Accept
  validated search, filters, sort and page parameters. Keep assignment out of
  ordinary edit requests. Reserve permanent deletion for the separate delete
  action.

- **files** keeps upload, confirmation, download and deletion operations with
  current ownership checks, plus a proposed list of ready uploads. Keep object
  storage cleanup independent from customer records.

- **audit** owns `/audit-logs`, filtered timeline reads, event writes and
  category retention. Customer history must pass both customer read access and
  history permission. Exclude restricted fields from timeline results.

## Authorization walkthrough

**Request.** A manager edits a customer through `PATCH /api/customers/{id}`.
Keep `AuthenticationGuard` and `@CurrentUser()`. Extend the existing guard flow
to support protected ADMIN routes and a typed
`@RequireAction('customers.update')` check. Only known public authentication
flows bypass session checks. A current session alone remains sufficient for
`/auth/me`.

**Data access.** Resolve the action and scope once per request. For Own, the
update must match both the customer ID and the employee as current assignee. For
All, match the ID. Return a permission error for a missing action and a
consistent not-found response for an inaccessible record. Never trust a
client-provided actor. Recheck scope during writes so a transfer cannot leave
stale edit rights.

**Result.** Validate the request with a strict Zod schema and explicit scalar
pipes. Write the change and audit record in a Prisma transaction. Return a
public DTO. Use the existing field error format for duplicate email. Check all
IDs before committing bulk updates. Do not use a generic CRUD base class or an
extra repository layer.

## Authentication contract and SDK

**Current dependency.** The login response and `/auth/me` expose
`AuthUserDto.role`. The request context, role guard, generated client, React
validation, access checks, navigation and profile refresh all assume one role.
Access tokens already carry user and session identity. Keep permissions out of
token claims.

**Replace the single role directly.** Login and `/api/auth/me` return `roles`
and `effectiveActions` in place of `role`. The server resolves role grants and
individual exceptions. Keep the existing username and password request, access
token and refresh cookie flow.

**Coordinated release.** Update NestJS, the generated SDK and React together.
Remove the legacy role field from the API response with no compatibility period.
Check for other clients before release. Older open tabs may need a reload. Keep
database backfill and removal of the old column separate from the response
change.

**Verification for implementation.** Confirm Prisma validation and generation,
then check the generated OpenAPI document at `apps/api/.generated/openapi.json`,
SDK paths and callers. Run repository checks from the root. Verify a blocked
employee, stale session, last-admin protection, expired override, transfer
during an edit, duplicate email, denied bulk operation and scoped counts. No
live migration or API verification has run.

# Proposed React frontend

**Use the existing feature structure.** Keep `auth`, `customers`, `files` and
`workspace`. Add `users`, `access` and `audit`. Keep Admin as a navigation
group. Each feature owns its pages, forms, API adapters and query options.
Routes compose features, validate search parameters and share access rules with
navigation.

**Access checks.** Replace static role labels and permission maps in the
sidebar, application layout and personal permissions page. Use one `canAccess`
rule for route guards, navigation, `PermissionGuard` and a small
`usePermissions()` hook. For Own, check the current assignee when displaying row
actions. The API rechecks scope on every request.

**Refresh behavior.** Validate login and profile responses against the SDK.
Compare role and effective action values independently of ordering. If access
changes while the employee stays signed in, preserve the session scope and
trigger the existing cache clear and router invalidation. Check that removing a
permission updates navigation and open pages even when the role name stays the
same.

**Users workflow.** The create dialog handles initial account details. Profile
edits, roles and overrides, session controls and history belong on the employee
page. Proposed routes are `/admin/users` and `/admin/users/$userId`. Preserve
list filters and pagination on return. Show the activation link once on
successful creation. Keep the dialog open with the entered values on a
validation error. Support direct links to each tab.

**Other screens.** Manage reusable roles and permissions separately from
employee assignments. Keep the personal permissions view distinct from admin
configuration. Replace the Customers mock and Workspace summary with the same
scoped SDK queries. Keep the existing customer editor and details flow.

**Verification.** Check direct links, back navigation, duplicate fields, failed
saves, expired overrides, filtered lists after permission changes, keyboard
focus, narrow widths and both themes. Verify a stale web client cannot silently
interpret the new response as the old one.

# Implementation roadmap

[Implementation roadmap](../.codex/plans/roadmap.md)

**Stages 1–4 · Foundation.** Prepare the Prisma models, account lifecycle, audit
writer and authorization rules. Change the login and profile responses with the
SDK and React in one coordinated release. Verify the effects of revoking an
action while an employee remains signed in.

**Stages 5–7 · Employee and customer workflows.** Build the Users dialog and
details page, then complete role and permission management. Replace the
Customers mock with the scoped API and verify that transfers update lists,
details, history and statistics.

**Stage 8 · Release checks.** Finish file and audit workflows, verify scheduled
cleanup and exercise the complete system with synthetic users in an isolated
environment. The roadmap lists source paths, dependencies and acceptance checks.
The database migration is a separate operational prerequisite.

# Rollout risks

- Review existing administrator assignments before granting full access. Older
  clients will need to reload or update when the single role field is removed.
  Recovery if all admins lose access remains an operational risk.
