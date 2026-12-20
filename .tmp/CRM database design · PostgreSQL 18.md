> Export snapshot. Use the [current local plan](../.codex/plans/database.md) for
> implementation.

Proposed schema for one company. The 12 tables below include three existing
models and nine new tables. Business choices already agreed in the main brief
still apply. Column choices, constraints and defaults are proposals for review.

# Reading the design

**Types.** A question mark means nullable. All other fields are required. Unless
specified, names ending in `_at` are `timestamptz(3)`, names ending in `_id` are
`uuid`, and descriptions, names, keys, hashes and contact values use `text`.
Status and choice lists are enums. Only defaults shown here are implicit.

**IDs and timestamps.** `id` is a UUID primary key. Keep existing identifiers.
Use
[PostgreSQL 18 uuidv7()](https://www.postgresql.org/docs/18/functions-uuid.html)
for new entity IDs. Join tables use the composite primary keys listed below. The
pair `created_at, updated_at` starts at the current time and Prisma updates
`updated_at` on edits. Keep SQL names in snake_case and Prisma fields in
camelCase.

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

# Users and authentication

## 1. users · extend

**Columns** — `id`, `login` unique, `email` unique, `password_hash?`, `status`
(PENDING by default, ACTIVE, BLOCKED, DEACTIVATED), `first_name`, `last_name`,
`middle_name?`, `employee_number?` unique, `phone?`, `job_title?`,
`created_by_user_id?`, `activated_at?`, `password_changed_at?`,
`last_login_at?`, `status_changed_at` default now, `status_changed_by_user_id?`,
`created_at`, `updated_at`.

**Rules** — Normalize login and work email to lowercase before writes. Only
login is used to authenticate. Work email is a required contact field managed by
administrators. Login is 3–50 characters, email up to 254. Use null for an
absent employee number. A pending account may have no password. Active accounts
require one. Derive display names from the name fields. Log the blocking reason
in audit history. Keep the existing status index. Remove the old role enum field
only after the transition.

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

## 2. sessions · extend

**Columns** — `id`, `user_id`, `user_agent?`, `ip_address?`, `last_seen_at`
default now, `expires_at`, `created_at`, `updated_at`. Proposed types are text
for the agent and inet for the address. Review existing values before
conversion.

**Idle and absolute limits.** Enforce both on protected requests and refresh.
Check expiration before updating activity. `last_seen_at` tracks qualifying user
activity. Background refresh, polling and automatic profile checks must not
extend it. `expires_at` is fixed at sign-in. Configure durations separately.
Keep `(user_id, last_seen_at)` and `(user_id, created_at)` indexes and the
existing user deletion cascade. Add `(expires_at)` for cleanup. Revoke sessions
on blocking, deactivation or password reset. Audit revocations. See
[OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

## 3. user_tokens · new

**Columns** — `id`, `user_id`, `purpose` (ACTIVATION or PASSWORD_RESET),
`token_hash` unique, `created_by_user_id`, `created_at` default now,
`expires_at`. Unique `(user_id, purpose)`.

**Rules** — A row represents the latest outstanding link. Reissue replaces it.
Successful submission consumes it atomically with the account change. Reject
expired links, wrong purposes and invalid account states. Audit issue, use and
cancellation without storing the raw link. Use `(expires_at)` for cleanup.
Remove consumed and revoked rows. Keep history in audit logs only.

# Roles and permissions

**Six authorization tables.** A valid session for an active ADMIN grants every
supported action with All scope wherever applicable. Resolve ordinary roles and
individual overrides only for non-admins. Developers define typed action keys
and supported scopes. Reject unknown keys. Use `customers.update` consistently
in NestJS, the SDK and React.

**Grant values.** Use `ALLOW` for unscoped actions and `OWN` or `ALL` for scoped
actions. Only individual overrides may also specify `DENY`. No override row
means Inherit. Validate each value against its action key at write time and deny
unsupported combinations at read time.

## 4. roles · new

**Columns** — `id`, `key` unique, `name` unique, `description?`,
`created_by_user_id?`, `created_at`, `updated_at`. Keys are stable, normalized
identifiers. Reserve `admin` as an immutable system role. Bootstrap can have a
null creator. Block deletion while referenced.

## 5. permissions · new

**Columns** — `id`, `key` unique, `name` unique, `description?`,
`created_by_user_id?`, `created_at`, `updated_at`. Editing a permission affects
every role using it. Review the affected employees before saving. Restrict
deletion while linked.

## 6. permission_actions · new

**Columns** — `permission_id` → permissions, `action_key`, `grant_level`.
Primary key `(permission_id, action_key)`. Reverse index
`(action_key, permission_id)` for impact review. Put scope here so one
permission can grant All for viewing and Own for editing.

## 7. role_permissions · new

**Columns** — `role_id` → roles, `permission_id` → permissions. Primary key
`(role_id, permission_id)`. Reverse index `(permission_id, role_id)`. Record
membership edits in audit history.

## 8. user_roles · new

**Columns** — `user_id`, `role_id` → roles, `assigned_by_user_id?`,
`assigned_at` default now, `expires_at?`. Primary key `(user_id, role_id)`.
Reverse index `(role_id, user_id)`. A null actor is reserved for bootstrap or
migration.

**Rules.** Check the protected `admin` role by its stable key. Only admins can
manage access. Keep admin assignments permanent and prevent concurrent removal
or blocking of the last active admin. For other users, ignore expired
assignments and take the broadest role grant for each action before applying
personal overrides.

## 9. user_action_overrides · new

**Columns** — `user_id`, `action_key`, `effect` (ALLOW, OWN, ALL or DENY),
`expires_at?`, `updated_by_user_id`, `created_at`, `updated_at`. Primary key
`(user_id, action_key)`. The audit entry holds the required reason.

**Rules** — For a regular employee, a live override replaces all role grants for
the action. Inherit removes the row. An expiry restores current role grants,
even if this broadens access. Preview the result with known expirations. Use the
same evaluation for list filters, detail access, updates, exports, bulk actions
and history.

## Effective access

**Default manager role.** Allow creation and grant Own for viewing, editing,
archiving, restoring and viewing statistics. Use the creator as the initial
assignee. Reserve transfer and permanent deletion for admins by default. History
needs its own permission. Admins can configure different business role grants.

**Read paths.** Check the active account and session first. Resolve ADMIN
membership through `user_roles` and `roles`. For regular users, combine active
grants through `user_roles`, `role_permissions` and `permission_actions`, then
apply `user_action_overrides`. A new supported action is available to admins
immediately. Regular users need a grant.

# Files and audit history

## 10. files · keep existing model

**Columns** — `id`, `owner_user_id`, `bucket`, `key`, `original_name`,
`content_type`, `size_bytes` integer, `checksum_sha256?`, `status` (PENDING by
default, READY, DELETING, DELETED), `upload_expires_at?`, `ready_at?`,
`deleted_at?`, `created_at`, `updated_at`.

**Rules** — Retain existing storage types, ownership restrictions, unique
`(bucket, key)` and indexes `(owner_user_id, status, created_at)`,
`(status, created_at)` and `(status, upload_expires_at)`. The 50 MB upload limit
fits the existing size field. Keep cleanup and retry behavior. Issuing a signed
link is auditable, but does not prove the file was downloaded. Customer access
does not grant file access. The current API checks uploader ownership for
completion, download links and deletion. Proposed addition for the Files page is
a paginated list of the employee’s ready uploads. This needs no extra table.

## 11. audit_logs · new

**Columns** — `id`, `created_at` default now, `category` (SECURITY,
ADMINISTRATION, BUSINESS), `action`, `outcome` (SUCCESS, FAILURE, DENIED),
`actor_user_id?`, `entity_type?`, `entity_id?`, `request_id?` text, `reason?`,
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
`(actor_user_id, created_at, id)`, `(entity_type, entity_id, created_at, id)`.
Keep application writes append-only except configured retention cleanup. No
automatic deletion for an unconfigured category. Filter timeline fields and
require both current record access and history access.

# Customer data for managers

## 12. customers · new

**Columns** — `id`, `name`, `email` unique, `company?` text, `phone?`, `notes?`,
`status` (LEAD by default, ACTIVE, ARCHIVED), `assigned_to_user_id`,
`assigned_by_user_id`, `assigned_at` default now, `created_by_user_id`,
`updated_by_user_id`, `created_at`, `updated_at`.

**Relationships.** All employee references point to users. Default the assignee
and actors to the creator. Validate the new assignee is active. Restrict
transfers through `customers.assign` with Own or All. A transfer leaves the
creator unchanged and can remove the previous assignee’s access. Recheck access
and the current assignee in the transfer transaction. Write the audit entry with
that change. A former assignee with only Own access should lose both record and
timeline access.

**Indexes.** Use `(created_at, id)` for All,
`(assigned_to_user_id, created_at, id)` for Own and `(name, id)` for
alphabetical lists. Keep the email unique constraint. Measure search and status
filter performance before adding more indexes.

**Form compatibility** — Name 2–100 characters, normalized email up to 254,
optional company up to 100, phone up to 30 with 7–15 digits, notes up to 500.
Use null for empty optional fields. Preserve the mock’s unique email rule across
all customers, including archived ones. Handle duplicate writes without exposing
the conflicting record. Keep archive reversible and deletion separate.

**List and statistics.** Apply access restrictions, search, assignee and
creation dates first. Search name, email, company and phone. Count all matches
and totals by status before applying the selected status. Count filtered rows
before paging. Sort by creation date, name or company with ID as a stable
tie-breaker. Derive statistics from these records, with no extra table.

# Rollout and verification

1. Compare the actual deployed schema and time zone assumptions before
   migration. Keep existing IDs. Existing Prisma DateTime columns have no
   explicit time zone mapping. Use timestamptz for new instants and review any
   legacy conversion separately.

2. Add new tables and initially nullable required profile fields. Require
   complete new accounts. Backfill existing employee data from approved sources.
   Check duplicate identifiers, and missing profile values before tightening
   constraints. Do not invent work emails.

3. Review existing ADMIN accounts before granting full access. Backfill
   `user_roles` and verify the first protected admin. Switch the guard, request
   context, seed and profile consumers together. Replace the single API role
   field directly in the same release as the SDK and React updates. Keep the old
   database column only for the rollback window, then remove it separately.

4. Verify constraints and access using synthetic data in an isolated
   environment. Cover two roles granting the same action, expired restrictions,
   reassignment during updates, last-admin protection, concurrent duplicate
   email writes, blocked sessions, failed bulk updates and scoped timelines.
   Inspect query plans at realistic volumes before expanding indexes.

5. Validate Prisma and regenerate the client and SDK through the repository
   scripts. Review API compatibility, lint, typecheck and build both
   applications. This document is a proposal only. No migration, schema
   validation or runtime checks have run.
