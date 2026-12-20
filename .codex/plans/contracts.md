# CRM API and access rules

[CRM brief](README.md) · [Database](database.md) ·
[Library integration](dependencies.md) · [Roadmap](roadmap.md)

Use six NestJS features under `apps/api/src/modules`. Keep thin controllers,
strict named Zod bodies, scalar pipes, explicit response projections, request
context, throttling and the existing exception filter. Services own transactions
and policy enforcement. Keep one API and the separate worker and scheduler. No
generic CRUD base class or extra repository layer is needed.

The tables below propose paths relative to `/api` and concrete defaults for
contract review. Preserve existing controller operation IDs. Regenerate the SDK
and verify every caller when a contract changes. Keep application logic outside
the SDK.

## Auth and sessions

| Endpoint                                           | Contract                                                                                                                                  |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /auth/login`                                 | Preserve `{ login, password }`. Return `{ accessToken, user }` and set the HttpOnly refresh cookie.                                       |
| `GET /auth/me`                                     | A valid active session returns the same user projection as login. Keep personal permissions available even without Workspace.             |
| `POST /auth/refresh`, `POST /auth/logout`          | Preserve cookie handling, token-only refresh response and 204 logout.                                                                     |
| `POST /auth/activate`, `POST /auth/reset-password` | Public, throttled submissions with `{ token, password }`. Enforce purpose and state, return 204 and require a fresh login.                |
| `GET /auth/sessions`, `DELETE /auth/sessions/{id}` | List and revoke only the caller’s sessions. Mark the current one and clear local credentials if revoked.                                  |
| `POST /auth/activity`                              | Proposed authenticated idle update on recent foreground input. Rate-limit and coalesce calls. No background timer alone may initiate one. |

**User projection.** Replace the single role with
`{ id, login, roles, effectiveActions }`. Return active roles as
`{ key, name }[]`. Use a sparse map from known action key to `ALLOW`, `OWN` or
`ALL`. For example, a manager may have `"customers.view": "ALL"` and
`"customers.update": "OWN"`. Omit denied actions. Expose the supported key enum
through the action catalog and grant levels through Swagger. Validate keys and
values in React. Do not serialize rule conditions, token digests or
administrative reasons.

**Session policy.** Use one server clock for the decision. Require ACTIVE, a
matching user and session, current time before `expiresAt` and
`lastSeenAt + idleTTL`, and valid token credentials. Apply the same predicates
to the conditional activity write. Carry the verified JWT `sid` through the
authenticated request for activity and current-session checks. The current
[auth service](../../apps/api/src/modules/auth/auth.service.ts) returns only the
user. Keep the session identifier out of the public user DTO. Never use a
client-supplied session ID to mark activity. Replace
[refresh-driven activity](../../apps/api/src/modules/auth/auth-session.service.ts).
Refresh, automatic profile reads, polling and prefetch never extend either
deadline. Validate positive idle, absolute, activation and reset durations
alongside token TTLs. Idle cannot exceed absolute. Keep the server authoritative
even when a JWT outlives the session. See
[OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

**Login races.** Verify the password outside the transaction. For both hash
formats, condition the login write on the verified hash still matching and the
account still being ACTIVE. Update last login, perform any hash upgrade, create
the session and record success in the same transaction. If a reset or block wins
the race, do not issue a session. If login commits first, the subsequent reset
or block must revoke that session.

**Secrets.** Propose
[a minimum of 15 characters](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
and the current maximum of 128 for new passwords across production seed,
activation and reset, retaining the existing login range for current
credentials. Never trim passwords. Use the [hash transition](dependencies.md).
Generate random, single-use tokens, persist only digests and build links from a
trusted web origin. Send the secret in a URL fragment, strip it immediately on
the form and submit it only in the body. Return link responses with caching
disabled. Keep secrets out of logs, telemetry and Query state. Check the token
digest, purpose, expiry and account state before hashing a new password. Recheck
all four in the short transaction, conditionally consume the token, change
credentials and audit atomically. Return a generic failure for unavailable
links. See
[OWASP recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

## Users and access

All endpoints in this section require current protected `admin` membership.
Business grants and individual overrides cannot confer administrator authority.

| Endpoint                                                                        | Inputs and behavior                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /users`, `GET /users/{id}`                                                 | Search login, name, email or employee number. Filter by status and active role membership. Sort by creation time, login or name with ID tie-breaker. Return `{ items, total }` or one public employee profile.          |
| `POST /users`, `PATCH /users/{id}`                                              | Accept login, work email, first and last name. Allow optional middle name, employee number and phone. Create PENDING with an activation link shown once. Keep status, credentials and assignments out of generic edits. |
| `PATCH /users/{id}/status`                                                      | Accept target status and reason when required. Block or deactivate atomically with session and token revocation. Never activate by profile edit.                                                                        |
| `POST /users/{id}/activation-link`, `POST /users/{id}/reset-link`               | Issue only for PENDING or ACTIVE respectively. Show the replacement link once.                                                                                                                                          |
| `GET /users/{id}/sessions`, `DELETE /users/{id}/sessions/{sessionId}`           | Project session metadata and deadlines without credentials. Constrain revocation to the specified user.                                                                                                                 |
| `GET /users/{id}/history`                                                       | Filter employee events, excluding secrets and unrelated security details.                                                                                                                                               |
| `GET /actions`, `GET /roles`, `GET /permissions`                                | List developer-defined actions with valid levels, roles and permissions.                                                                                                                                                |
| `POST /roles`, `POST /permissions` and `GET`, `PATCH`, `DELETE` on each `/{id}` | Create and edit groups with permission IDs or action grants. Protect system keys and reject deletion while referenced.                                                                                                  |
| `PUT /users/{id}/roles`                                                         | Replace assignments with distinct role IDs and optional deadlines. Require a reason for admin changes.                                                                                                                  |
| `PUT /users/{id}/overrides/{actionKey}`                                         | Accept exact effect or INHERIT, optional expiry and mandatory reason. Inherit deletes the row. Reject overrides for admins.                                                                                             |
| `GET /users/{id}/access`, `POST /access/preview`                                | Show grants, sources and scheduled expirations. Preview proposed assignments, overrides and shared group changes without writing. Include affected employee counts.                                                     |

Use `/admin/users`, `/admin/roles` and `/admin/permissions` for administration.
Keep `/permissions` personal. Guard `/audit-logs` separately. Keep route
composition in `routes` and feature logic in `modules`.

Proposed transitions are PENDING → ACTIVE through activation, ACTIVE ↔ BLOCKED,
and PENDING, ACTIVE or BLOCKED → DEACTIVATED. Unblock with a fresh sign-in.
Return a departed employee to PENDING only after reviewing access, clearing
previous credentials and issuing a new activation link. Never revive old
sessions. Recheck the actor, target account and last active admin inside every
affected transaction. Show increases in access on override expiry. Use the same
evaluator for preview and enforcement. Apply the [mandatory reasons](README.md)
to the new values and the grants being removed. A change that removes an admin
must require a reason even if the request contains no admin role.

## Action catalog and enforcement

| Keys                                                                                                   | Valid grant | Default manager                    |
| ------------------------------------------------------------------------------------------------------ | ----------- | ---------------------------------- |
| `workspace.view`, `files.view`, `files.upload`, `files.download`, `files.delete`                       | ALLOW       | Allow Workspace and personal files |
| `customers.create`                                                                                     | ALLOW       | Allow                              |
| `customers.view`, `customers.update`, `customers.archive`, `customers.restore`, `customers.statistics` | OWN or ALL  | Own                                |
| `customers.assign`, `customers.delete`, `customers.history.view`                                       | OWN or ALL  | No grant                           |
| `audit.view`, `audit.export`                                                                           | ALLOW       | No grant                           |

1. Authenticate first. Resolve active roles, discard expired assignments and
   take the broadest grant per action. Apply the exact live override last. An
   unexpired DENY removes the grant. The protected admin receives all supported
   actions. Fail closed on unknown or incompatible values. Never infer
   permissions from display names.
2. Extend the role guard for admin routes. Use typed
   `@RequireAction('customers.update')` for the coarse action check. Compile the
   resolved map to CASL. Preserve the complete action key as the CASL action.
   Use `Customer` as the subject and constrain OWN to the current `assigneeId`.
   Use the same key and subject in React, with a tagged record for row checks. A
   subject-type check alone cannot authorize a record.
3. In the service, combine
   `accessibleBy(ability, 'customers.update').ofType('Customer')` and business
   predicates with AND. For existing customer operations intersect view and
   operation scopes. Never merge predicates by overwriting fields. Include ID,
   current assignee and expected state where relevant in write filters. Recheck
   in the transaction and verify affected rows before commit. Never accept a
   client actor.
4. Use 401 for invalid sessions, 403 for missing actions, 404 for absent or
   out-of-scope rows and 409 for conflicting state or protected references.
   Return the existing 400 `VALIDATION_FAILED` field format for invalid values
   and uniqueness races. Avoid identifying conflicting records. Write successful
   changes and audit rows atomically. Record failures separately after rollback.

## Customers

| Endpoint                                                       | Policy and result                                                                                                                                                                                                                                                          |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /customers`, `GET /customers/{id}`                        | Require view. Return the list below or a scoped detail.                                                                                                                                                                                                                    |
| `POST /customers`                                              | Require create. Set creator and assignee from the session. Allow lead or active initially. Return just an acknowledgement if the caller cannot view the new row.                                                                                                           |
| `PATCH /customers/{id}`                                        | Require update. Edit name, email, company, phone and notes. Exclude assignment and status.                                                                                                                                                                                 |
| `PATCH /customers/status`                                      | Accept distinct IDs and a target status for one row or a page of up to 50. Require update between lead and active, archive to enter archived, restore to leave archived. Check each transition. Roll back the entire batch on any denied, missing or changed row.          |
| `GET /customers/assignees`, `PATCH /customers/{id}/assignment` | Offer a minimal active employee lookup for transfer, and scoped filter choices for readers. Accept `{ assigneeId }` for transfer. Require assign, including the current owner match for OWN. Recheck the active target. Return 204 to avoid exposing a transferred record. |
| `DELETE /customers/{id}`                                       | Require delete. Permanently remove the row and preserve the audit event.                                                                                                                                                                                                   |
| `GET /customers/{id}/history`                                  | Intersect view and history scope on the current customer. Limit fields to approved business changes.                                                                                                                                                                       |

Document both create outcomes in OpenAPI. Return 201 with a public detail when
viewable or 204 without a body for create-only access. Return 200 with the
detail on edit. Keep the create dialog reachable for employees with only
`customers.create` without loading the list or details. After a 204, show
success and close the dialog without redirecting to a detail. Return only
still-visible rows after a bulk change. Register static paths before dynamic ID
routes. For assignment lookup expose only IDs and display names of active
targets to authorized assigners. For filtering return only assignees of
currently viewable records. Keep existing lowercase customer statuses on the
wire and map them to database enums in NestJS. Expose id, editable fields,
status, timestamps, assignee ID and display name. Map null optional fields to
empty strings only in form state. Keep separate status controls on edit so an
ordinary save cannot bypass archive permission. Validate the actual transition
against the stored status, including for each row of a bulk request.

**List.** Preserve
[existing search defaults](../../apps/web/src/modules/customers/model/customers.constants.ts).
Validate trimmed `q` up to 100 characters, `status`, `sort`, `order`, positive
`page`, `size` of 10, 20 or 50, optional `assigneeId`, `createdFrom` inclusive
and `createdBefore` exclusive. Require UTC instants on the API and reject equal
or reversed bounds. Use the same paging limits for other paged lists. Use a
stable ID tie-breaker and null companies last.

**Creation date filter.** The shadcn Date Picker includes both selected days.
For the web UI use the browser’s local calendar. Convert the start to local
midnight and the end to the start of the following local day, then serialize
both as UTC instants. Advance by a calendar day, never a fixed 24 hours. For a
single day, selecting the same date twice includes the entire day. Use the same
bounds for the URL, query key, list and counts. A cleared range omits both
parameters. Keep the server’s time zone out of this conversion.

**Response.** Return `{ items, total, counts }` in one consistent read snapshot.
Apply view, search, assignee and date filters first. Count
`{ all, active, lead, archived }` within the additional statistics scope before
status filtering. Use null if statistics are unavailable. If statistics are
narrower than the list, label the scope explicitly. Apply status to the viewable
rows, compute total, then sort and page. Workspace reuses the authorized default
list. See [Query and cache behavior](tanstack-query.md).

## Files and audit

Keep the [file routes](../../apps/api/src/modules/files/files.controller.ts).
Require upload for creation and confirmation, download for signed links and
delete for removal. Add `GET /files` for the caller’s READY uploads with
`files.view`. Enforce owner identity independently on every file operation.
Track link issuance separately from storage transfer.

Use `GET /audit-logs` with `audit.view` and filter by category, action, outcome,
actor, entity and date. Require both view and export for
`GET /audit-logs/export`. Propose a bounded JSON export of the current filtered
page with the same redaction. Audit the export. Apply
[reason and retention rules](README.md) to security, administration and business
events. Reuse one event store for all timelines.
