# CRM database design for PostgreSQL 18

[CRM brief](README.md) · [Access and API contracts](contracts.md) ·
[Roadmap](roadmap.md)

The target has 12 tables. Extend users and sessions, keep files and add nine
tables. The [current Prisma models](../../apps/api/prisma/models/) remain the
baseline for the first additive change. The rollout below separates the final
schema from the transition.

## Reading the design

**Types.** A question mark means nullable. All other fields are required. For
new columns unless specified, names ending in `_at` are `timestamptz(3)`, names
ending in `_id` are `uuid`, and descriptions, names, keys, hashes and contact
values use `text`. Status, purpose, grant level, effect, category and outcome
use Prisma enums. Action keys are text. Use explicit Prisma native types for
UUID, timestamptz, inet and jsonb. Only defaults shown here are implicit.

**IDs and timestamps.** `id` is a UUID primary key. Keep existing identifiers.
Use
[PostgreSQL 18 uuidv7()](https://www.postgresql.org/docs/18/functions-uuid.html)
as the database default for primary IDs on new tables. Keep the existing UUID
defaults on users, sessions and files. Accept both UUID versions at HTTP and SDK
boundaries. Join tables use the composite primary keys listed below. Default
creation timestamps to now. Initialize `updated_at` at creation and use Prisma
to update it on edits. Keep SQL names in snake_case and Prisma fields in
camelCase.

**User references.** Pair actions with their timestamps, such as `created_by`
and `created_at`. The columns `created_by`, `updated_by`, `assigned_by` and
`status_changed_by` are UUID foreign keys to `users.id`. Use nouns with `_id`
for the related person, such as `user_id`, `assignee_id` and `actor_id`. Keep
the existing `files.owner_user_id` to avoid a migration just for naming. In
Prisma, use `createdBy` for the UUID and `creator` for the relation, and
`assigneeId` for the UUID and `assignee` for the relation.

**Relationships.** User and actor references point to `users.id`. Restrict
parent deletion unless explicitly stated. Retain blocked users for attribution.
Index the main read paths and reverse joins.
[PostgreSQL foreign keys](https://www.postgresql.org/docs/18/ddl-constraints.html)
do not automatically index the referencing columns. Avoid duplicate indexes on
unique keys and rarely queried actor fields.

**Integrity.** Enforce primary keys, unique constraints, enums, nullability and
foreign keys in PostgreSQL. Normalize input on every write, including imports.
Enforce lengths, cross-field rules and authorization in the API and workers.
Document any additional database checks separately for migration review. The
repository requires Prisma-only changes and prohibits running migrations or raw
SQL here.

## Users and authentication

### 1. users · extend

**Columns** — `id`, `login` unique, `email` unique, `password_hash?`, `status`
(PENDING by default, ACTIVE, BLOCKED, DEACTIVATED), `first_name`, `last_name`,
`middle_name?`, `employee_number?` unique, `phone?`, `created_by?`,
`activated_at?`, `password_changed_at?`, `last_login_at?`, `status_changed_at`
default now, `status_changed_by?`, `created_at`, `updated_at`.

**Profile storage.** Keep names, work email, employee number and phone on
`users`. They share the account lifecycle and appear in employee searches and
details. A separate Profile tab needs no separate table. Select only the fields
needed for each request. Keep the password hash out of profile reads. Consider a
separate table if HR data later requires different access or retention rules.

**Rules** — Normalize login and work email to lowercase before writes. Only
login is used to authenticate. Work email is a required contact field managed by
administrators. Login is 3–50 characters, email up to 254. Use null for an
absent employee number. Keep the existing varchar(50) login limit. A pending
account may have no password. Active accounts require a password hash. Derive
display names from the name fields. Log the blocking reason in audit history.
Keep the status index. Add (`created_at`, `id`) for the default employee list.
Remove the old role enum field only after the transition.

**Account lifecycle.** PENDING awaits activation. Only ACTIVE accounts can sign
in. BLOCKED temporarily suspends access. DEACTIVATED preserves a former
employee’s history and requires a new access review before return. Both revoke
sessions and outstanding links. Keep the latest status transition on the user
and the full sequence in audit history.

**Admin → Users is the complex CRUD example.** Use `users` for employee profiles
and status, `user_roles` for role selection and filtering,
`user_action_overrides` for exceptions, `sessions` for revocation and
`audit_logs` for history. Filter by role membership without duplicating
employees in lists or counts. Deactivate accounts to preserve attribution.

### 2. sessions · extend

**Columns** — `id`, `user_id`, `user_agent?`, `ip_address?`, `last_seen_at`
default now, `expires_at`, `created_at`, `updated_at`. Preserve the existing
agent and IP column types and limits (512 and 45 characters). A later move to
inet for legacy addresses requires data review. Use inet for new audit
addresses.

**Idle and absolute limits.** Enforce both on protected requests and refresh.
Check expiration before updating activity. `last_seen_at` tracks qualifying user
activity. Background refresh, polling and automatic profile checks must not
extend it. `expires_at` is fixed at sign-in. Configure durations separately.
Keep `(user_id, last_seen_at)` and `(user_id, created_at)` indexes and the
existing user deletion cascade. Add `(expires_at)` for cleanup. Revoke sessions
on blocking, deactivation or password reset. Audit revocations. See
[OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

### 3. user_tokens · new

**Columns** — `id`, `user_id`, `purpose` (ACTIVATION or PASSWORD_RESET),
`token_hash` unique, `created_by`, `created_at` default now, `expires_at`.
Unique `(user_id, purpose)`.

**Rules** — A row represents the latest outstanding link. Reissue replaces it.
Successful submission consumes it atomically with the account change. Reject
expired links, wrong purposes and invalid account states. Audit issue, use and
cancellation without storing the raw link. Use `(expires_at)` for cleanup.
Remove consumed and revoked rows. Keep history in audit logs only.

## Roles and permissions

**Six authorization tables.** A valid session for an active ADMIN grants every
supported action with All scope wherever applicable. Resolve ordinary roles and
individual overrides only for non-admins. Developers define typed action keys
and supported scopes. Reject unknown keys. Use `customers.update` consistently
in NestJS, the SDK and React.

**Grant values.** Use `ALLOW` for unscoped actions and `OWN` or `ALL` for scoped
actions. Only individual overrides may also specify `DENY`. No override row
means Inherit. Validate each value against its action key at write time and deny
unsupported combinations at read time.

### 4. roles · new

**Columns** — `id`, `key` unique, `name` unique, `description?`, `created_by?`,
`created_at`, `updated_at`. Keys are stable, normalized identifiers. Reserve
`admin` as an immutable system role. Bootstrap can have a null creator. Block
deletion while referenced.

### 5. permissions · new

**Columns** — `id`, `key` unique, `name` unique, `description?`, `created_by?`,
`created_at`, `updated_at`. Editing a permission affects every role using it.
Review the affected employees before saving. Restrict deletion while linked.

### 6. permission_actions · new

**Columns** — `permission_id` → permissions, `action_key`, `grant_level`.
Primary key `(permission_id, action_key)`. Reverse index
`(action_key, permission_id)` for impact review. Put scope here so one
permission can grant All for viewing and Own for editing.

### 7. role_permissions · new

**Columns** — `role_id` → roles, `permission_id` → permissions. Primary key
`(role_id, permission_id)`. Reverse index `(permission_id, role_id)`. Record
membership edits in audit history.

### 8. user_roles · new

**Columns** — `user_id`, `role_id` → roles, `assigned_by?`, `assigned_at`
default now, `expires_at?`. Primary key `(user_id, role_id)`. Reverse index
`(role_id, user_id)`. A null actor is reserved for bootstrap or migration.

**Rules.** Check the protected `admin` role by its stable key. Only admins can
manage access. Admin assignments cannot expire. Never allow a removal, block or
deactivation to leave zero active administrators. Use the same serializable
transaction for the membership check, change and audit event. Retry bounded
serialization conflicts with a fresh read of the actor and active admin count.
For other users, ignore expired assignments and take the broadest role grant for
each action before applying personal overrides.

### 9. user_action_overrides · new

**Columns** — `user_id`, `action_key`, `effect` (ALLOW, OWN, ALL or DENY),
`expires_at?`, `updated_by`, `created_at`, `updated_at`. Primary key
`(user_id, action_key)`. The audit entry holds the required reason.

**Rules** — For a regular employee, a live override replaces all role grants for
the action. Inherit removes the row. An expiry restores current role grants,
even if this broadens access. Preview the result with known expirations.
Evaluate deadlines as expired at or before the server decision time. Record the
expiry on the original audited grant or override. Use the same evaluation for
list filters, detail access, updates, exports, bulk actions and history.

### Effective access

**Default manager role.** Allow creation and grant Own for viewing, editing,
archiving, restoring and viewing statistics. Use the creator as the initial
assignee. Reserve transfer and permanent deletion for admins by default. History
needs its own permission. Admins can configure different business role grants.

**Read paths.** Check the active account and session first. Resolve ADMIN
membership through `user_roles` and `roles`. For regular users, combine active
grants through `user_roles`, `role_permissions` and `permission_actions`, then
apply `user_action_overrides`. A new supported action is available to admins
immediately. Regular users need a grant.

## Files and audit history

### 10. files · keep existing model

**Columns** — `id`, `owner_user_id`, `bucket`, `key`, `original_name`,
`content_type`, `size_bytes` integer, `checksum_sha256?`, `status` (PENDING by
default, READY, DELETING, DELETED), `upload_expires_at?`, `ready_at?`,
`deleted_at?`, `created_at`, `updated_at`.

**Rules** — Retain existing storage types, ownership restrictions, unique
`(bucket, key)` and indexes `(owner_user_id, status, created_at)`,
`(status, created_at)` and `(status, upload_expires_at)`. Keep the
[50 MB upload limit](../../apps/api/src/modules/files/files.constants.ts) within
the existing integer size bound. Keep cleanup and retry behavior. Issuing a
signed link is auditable, but does not prove the file was downloaded. Customer
access does not grant file access. The current API checks uploader ownership for
completion, download links and deletion. Proposed addition for the Files page is
a paginated list of the employee’s ready uploads. This needs no extra table.

### 11. audit_logs · new

**Columns** — `id`, `created_at` default now, `category` (SECURITY,
ADMINISTRATION, BUSINESS), `action`, `outcome` (SUCCESS, FAILURE, DENIED),
`actor_id?`, `entity_type?`, `entity_id?`, `request_id?` text, `reason?`,
`changes?` jsonb, `metadata?` jsonb, `ip_address?` inet, `user_agent?` text.

**Rules** — No target foreign key because events span types and must survive
target deletion. For composite assignments, target the affected user or role and
identify the second key in approved metadata. Allow anonymous failed sign-ins
and system actors. Store only approved changes, excluding passwords, tokens and
signed links. Write business changes and their audit rows together. Record
failures separately from rolled-back writes. For file deletion, distinguish the
request from storage cleanup completion so a retry does not duplicate the
business event.

**Indexes** — `(created_at, id)`, `(category, created_at, id)`,
`(actor_id, created_at, id)`, `(entity_type, entity_id, created_at, id)`. Keep
application writes append-only except configured retention cleanup. No automatic
deletion for an unconfigured category. Filter timeline fields and require both
current record access and history access.

## Customer data for managers

### 12. customers · new

**Columns** — `id`, `name`, `email` unique, `company?` text, `phone?`, `notes?`,
`status` (LEAD by default, ACTIVE, ARCHIVED), `assignee_id`, `assigned_by`,
`assigned_at` default now, `created_by`, `updated_by`, `created_at`,
`updated_at`.

**Relationships.** All employee references point to users. Default the assignee
and actors to the creator. Validate the new assignee is active. Restrict
transfers through `customers.assign` with Own or All. A transfer leaves the
creator unchanged and can remove the previous assignee’s access. Recheck access
and the current assignee in the transfer transaction. Write the audit entry with
that change. A former assignee with only Own access should lose both record and
timeline access.

**Indexes.** Use `(created_at, id)` for All, `(assignee_id, created_at, id)` for
Own and `(name, id)` for alphabetical lists. Keep the email unique constraint.
Measure search and status filter performance before adding more indexes.

**Form compatibility** — Name 2–100 characters, normalized email up to 254,
optional company up to 100, phone up to 30 with 7–15 digits, notes up to 500.
Use null for empty optional fields. Preserve the mock’s unique email rule across
all customers, including archived ones. Handle duplicate writes without exposing
the conflicting record. Keep archive reversible and deletion separate.

**List and statistics.** Apply access restrictions, search, assignee and
creation dates first. Search name, email, company and phone. Compute status
totals only within the intersection of view and statistics access, before
applying the selected status. Without statistics access return null for counts.
Count viewable rows matching the selected status before paging. Sort by creation
date, name or company with ID as a stable tie-breaker. Derive statistics from
these records, with no extra table.

## Rollout and verification

1. **Inspect.** Confirm the target supports PostgreSQL 18, as in
   [Compose](../../compose.yaml). Compare actual schema and constraints. Confirm
   how the old timestamps were written before any conversion. Preserve the
   existing fields and their time semantics until reviewed.
2. **Expand.** Introduce the nine tables and new enum values. Keep the legacy
   role, existing status default and old writers working during expansion.
   Initially allow null for new required profile fields and session deadlines.
   Allow a null password hash only once all login readers handle it safely.
   PENDING users can be created without a hash. Deactivation before activation
   must remain possible. Reject ACTIVE accounts without a hash. New code writes
   explicit statuses and deadlines. Withhold new account states from old
   clients.
3. **Backfill.** Use approved employee data and small, repeatable primary-key
   batches. Check normalized login, email and employee number collisions. For
   existing sessions derive the absolute limit from creation time and the idle
   limit from last activity. Never extend a legacy deadline. Revoke unverifiable
   sessions at cutover. Reconcile writes since the initial copy.
4. **Map access.** Review each legacy ADMIN before granting the protected role.
   Assign regular employees only reviewed grants. Do not turn every USER into a
   manager. Verify at least one ACTIVE admin before switching enforcement. On a
   fresh installation, seed roles, permissions and a complete ACTIVE bootstrap
   employee atomically. On a collision leave the existing employee, credentials
   and roles untouched. Report if no active admin exists.
5. **Validate and switch.** Check for missing profiles, impossible statuses,
   ACTIVE accounts without hashes, missing deadlines and orphaned references.
   For live tables plan short lock waits, independent retries, concurrent index
   creation, staged constraint validation and updated planner statistics. Make
   required profile fields and session deadlines non-null after backfill. Switch
   the default to PENDING once old writers stop. Coordinate this with the
   [contract switch](roadmap.md). The access resolver must never fall back to
   the old role.
6. **Remove legacy fields later.** Keep the old column through the rollback
   window. Remove it and the unused enum in a separate approved change after
   verifying readers and rollback requirements. Rehearse failure recovery
   without resetting employee data or restoring old access grants. See the
   [password transition](dependencies.md).
7. **Verify.** Validate and generate Prisma via the root commands in the
   roadmap. In an isolated prepared database verify duplicate identifiers,
   concurrent assignments, exact overrides and expiry, blocked sessions, the
   last admin, transfers, atomic bulk failures and scoped timelines. Review
   query plans at realistic volumes before adding indexes for text search,
   sorting or retention. Migration execution is a separate operational task. No
   raw SQL, migrations or resets in this repository workflow.
