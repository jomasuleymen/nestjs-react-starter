# Enterprise CRM core for one company

Build one internal CRM. Administrators manage employees and access. Managers
work with persistent customer records. **Admin → Users** is the reference for
complex CRUD. Customers demonstrates scoped data, search, statistics and bulk
changes. There are no tenants, organizations, external accounts, delegation
tiers or MFA.

## Implementation readiness

**Ready to start stage 1.** The eight stages have inputs and acceptance
criteria. The dependencies have been checked against manifests, lockfile and
registry metadata. Integration, database rollout and recovery still need
evidence. Start with additive Prisma changes. Preserve the existing login and
profile response shape until the coordinated switch in stage 4.

| Read next                                 | What it settles                                                  |
| ----------------------------------------- | ---------------------------------------------------------------- |
| [Eight-stage roadmap](roadmap.md)         | Order, source files, manual checks and release boundaries        |
| [Database design](database.md)            | Twelve tables, constraints, indexes and backfill                 |
| [API and access rules](contracts.md)      | Proposed requests, permissions, scope and failure cases          |
| [Library review](dependencies.md)         | Version candidates, keep and removal decisions, hooks and checks |
| [TanStack Query guide](tanstack-query.md) | Existing patterns to preserve and work for real APIs             |

The [Prisma models](../../apps/api/prisma/models/),
[role guard](../../apps/api/src/modules/auth/guards/roles.guard.ts) and
[web rules](../../apps/web/src/modules/auth/model/auth.permissions.ts) still
assume one role. The web app currently grants both roles the same actions.
[Customer data](../../apps/web/src/modules/customers/api/customers.api.ts) lives
in a session-specific mock. The
[file API](../../apps/api/src/modules/files/files.controller.ts) already exists.

## Identity and sessions

- Keep username and password sign-in. Trim and lowercase the login. A unique
  work email is required and managed by administrators. Use it only for contact.
  Keep names, email, employee number and phone on `users`. Backfill required
  profile fields for existing accounts before enforcing constraints.
- Admins create PENDING accounts and share single-use activation links through
  an approved internal channel. For ACTIVE users, admins verify identity before
  issuing a reset link. No mail service is required. Use purpose-specific
  digests, expiration, atomic consumption and replacement on reissue. Opening
  the form consumes nothing.
- Only ACTIVE users may sign in. BLOCKED suspends use. DEACTIVATED preserves
  departure history. Revoke sessions and pending links on either transition and
  on successful password reset. Review access before reinstatement.
- End each session at the earlier of its idle or absolute deadline. Check both
  on refresh and protected requests. Keep JWT identity, localStorage access
  token, HttpOnly refresh cookie and cross-tab coordination. Never authorize
  from token permissions.

## Access

Developers define supported actions. Admins group them into permissions, attach
permissions to roles and assign multiple roles to employees. NestJS resolves the
action grants. CASL enforces them for Prisma queries and provides matching React
checks. Only a current, active administrator can manage users and access.

| Example for one scoped action             | Result                               |
| ----------------------------------------- | ------------------------------------ |
| Two active roles grant OWN and ALL        | ALL                                  |
| Those roles plus an individual Allow Own  | OWN                                  |
| A live Deny, even with multiple grants    | No access                            |
| Override expires or admin selects Inherit | Recompute from roles active then     |
| Protected admin membership                | Every known action, ALL where scoped |

Allow and Deny may expire. Show the source and expected result at expiry,
especially any increase. Apply expiry on reads without waiting for cleanup.
Reject unknown actions. Keep the protected `admin` role immutable and permanent.
Serialize changes that could remove the last active admin. Admins still follow
input, audit and resource ownership rules.

Login and profile responses replace `role` directly with `roles` and
`effectiveActions`. Update NestJS, OpenAPI, the generated SDK and React
together. Keep role evaluation on the server. Never accept user-authored CASL
conditions.

## Workflows

- **Users.** Search, filter by status or role, sort and page without duplicate
  employees. Create in a dialog. Use a dedicated page with linkable Profile,
  Access, Sessions and History tabs. Support edits, link reissue, role and
  override management, session revocation and deactivation. Preserve filters on
  return and form values on errors.
- **Access.** Manage reusable roles and permissions separately from assignments.
  Preview who a shared change affects. Keep personal permissions separate from
  admin configuration. Recheck open pages after an access change even if role
  names stay the same.
- **Customers.** Keep the editor and detail flow. Default managers can create,
  view, edit, archive, restore and see statistics for their own assignments.
  Default transfers and permanent deletion to admins. Keep these business grants
  configurable. Creator and assignee are independent. Require dedicated
  assignment access. Recheck the record after transfers.
- **Search and counts.** Search name, email, phone and company. Filter by
  assignee, status and creation date. Use the
  [shadcn Date Picker](dependencies.md) for an inclusive creation date range.
  Sort by creation date, name or company. Page on the server. Apply access and
  all filters except status before computing status counts. Apply status before
  the page total. Reuse results in Workspace. Validate every selected row before
  bulk writes. Keep the existing [React Query structure](tanstack-query.md) as
  the SDK replaces the mock.
- **Files.** Keep private uploads independent of customers. Preserve
  confirmation, download links, deletion, storage cleanup and retries. List the
  current employee’s ready files. Admins have all file actions within the same
  personal file boundary.

## Audit and operations

Record security events and every business change. Include login outcomes,
logout, access denial, link and session events, password and account changes,
grant changes, transfers, exports and file operations. Skip routine successful
reads. Distinguish signed link issuance from an actual download.

Require a reason for override edits or removal, role permission changes, changes
to shared action grants, admin grants or removal and blocking. Ordinary business
role assignments and forced sign-out allow optional notes. Link one bulk reason
to every affected event. Record changes atomically and failures separately.
Exclude credentials, tokens, signed URLs and raw request bodies.

Global audit, export and entity history have separate checks. A customer
timeline requires current record and history access. Show only approved business
fields and actor information. Hide security metadata and administrative reasons.
Configure security, administration and business retention separately. Leave
removal disabled for each unconfigured category. One event supplies both log and
timeline.

## Limits before release

The roadmap proposes concrete endpoint names, status transitions, activity
tracking and rollout defaults. Confirm these with the contract review before
changing public APIs. Review actual account mappings, support for existing
bcrypt hashes, the installed CASL integration and an isolated migration
rehearsal before release. Automated tests are deferred by request. Record manual
evidence and residual risk for each stage.
