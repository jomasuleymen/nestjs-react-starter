# Architecture log

## 2026-12-17 — Frontend engineering conventions

Adopted the [frontend handbook](frontend-engineering-handbook.md) for Starter
Web. Keep query state in TanStack Query, shareable filters in Router, session
state in Zustand and submitted drafts in React Hook Form. Use the full Zod entry
point for runtime validation. The web lint rules restrict alternative form and
schema imports.

Login and Customers use the same resolver and field presentation. Customer
queries are scoped to one login. During a transient refetch failure the last
usable result remains visible with a retry action.

The upload service owns the signed transfer and confirmation. Cancellation
before confirmation can clean up a pending file. After confirmation starts, a
missing response cannot prove that the server discarded the file. Avoid
automatic deletion or replay. The per-page queue drops completed file objects.

The Documents examples, real-time updates, offline writes and additional test
tools in the handbook are conditional guidance. They are outside this change.

## 2026-12-17 — Frontend audit follow-up

### 1. Reproducible generation

A broken local tslib link prevented OpenAPI generation. A frozen offline
reinstall with scripts disabled restored the pinned dependencies. No lockfile
changes. Forced `pnpm check --force` passed all 12 tasks without cache hits.

### 2. Session lifecycle

Serialize login, logout and refresh with a same-origin Web Lock and use a
per-tab promise queue where locks are unavailable. Clear outgoing UI
immediately. Recheck the profile after token rotation, a protected 403 or
returning to a tab with a profile at least one minute old. Re-evaluate routes
when the profile changes. A per-login scope keeps the in-memory Customers
service stable. Web type checking passed.

### 3. Runtime contracts and diagnostics

Validate login, profile, refresh token, signed URLs and completed file records
before using them. Keep these Zod checks in the consuming web layer and check
their shapes against SDK types. The SDK currently generates JSON schema metadata
and has no Zod dependency. No changes to code generation or public DTOs.

Normalized errors distinguish timeouts and contract failures. Honor Retry-After
in rate-limit feedback and suppress automatic retries when the server supplies a
delay. Serialize only status, kind, safe error code and request ID. Web lint and
type checking passed.

### 4. File operations

A per-visit queue starts up to three uploads. A 60-second inactivity timer
resets on transfer progress. Confirmation errors with an uncertain outcome
retain only the ID and message. Users can retry the idempotent completion call
without a second PUT. The transport returns a validated URL and the download
workflow checks cancellation before clicking the link. Leaving the row aborts
URL preparation. Web type checking and lint passed.

### 5. Keyboard navigation

Change selection independently of the mounted table. Old rows stay inert during
transitions. In Chrome, changing pages kept focus on the navigation button and
cleared selection. Completing a bulk operation focused the header checkbox.
Resetting empty filters targets the search input.

### 6. Forms and naming

Read customer field lengths from the generated create and update schemas for
both Zod and native input attributes. Use login.schema.ts for the login schema
and customers.schema.ts for URL parsing. Share the field-error mapper between
awaited submissions and mutation failures. Keep authentication failures at form
level. Web lint, type checking and build passed.

### 7. Automated tests

Deferred by request. No test suite or dependencies added.

### 8. Follow-up review

In isolated Chrome sessions with synthetic HTTP responses, a delayed logout
completed before the next login. A token refresh reloaded a downgraded role and
preserved a newly created customer. Malformed login responses left storage
empty. Field validation and HTTP 429 feedback were shown. A malformed upload
confirmation did not enable downloads. Retrying a 503 repeated completion for
the same ID without another PUT. Leaving Files during link preparation prevented
a late download.

These checks cover the web build with simulated services. They do not verify
production cookie delivery, object storage, multi-tab contention or the full
inactivity interval. Version conflicts for real customer records remain a future
backend integration decision.

## 2026-12-17 — Initial web loader

The HTML shell applies the saved or system theme before first paint and shows a
loading status while the React root is empty. The router's session fallback
shares the same styling. Both show the Starter logo and an indeterminate bar.
Reduced motion replaces the bar with a loading label. Keep the inline logo and
theme lookup in sync with `Brand` and `useColorScheme`.

Web lint, type checking and build passed. Chrome checks with delayed scripts and
simulated session responses covered login, Workspace and the error page, both
themes and reduced motion.

## 2026-12-17 — Web query and mutation keys

The original convention required a separate key file in each domain. The
[December 20 decision](#2026-12-20--tanstack-query-options) supersedes it.

## 2026-12-20 — Web interface rewrite

The protected shell and Workspace share the permission-filtered template list.
The sidebar example controls the application sidebar. On narrow screens, the
same links open in a modal drawer.

Shared primitives use Base UI, React 19 props and semantic Tailwind tokens. The
initial HTML and session fallback use skeletons in place of the earlier logo and
progress bar. Sonner reports completed writes. Field errors, lost upload
confirmations and stale data keep recovery actions beside the affected content.
Confirm permanent deletion before submitting it.

Isolated Chrome checks covered both roles, keyboard navigation, mobile layouts,
customer edits, theme switching and upload confirmation recovery. A simulated
failed confirmation repeated completion without a second upload. Live
authentication and storage remain unverified.

## 2026-12-20 — SaaS interface audit

Workspace reuses the default customer list query after checking view and
statistics access. The initial overview shows aggregates. The optional recent
list uses the four newest visible customers without another request. When
statistics cover only assigned customers and view covers all, the count links
also filter by the signed-in user's ID. The profile keeps the existing
`/sidebar` URL and menu controls. Personal sessions remain at `/permissions`.

Customer controls adapt to the table container. Resetting filters preserves
sorting and page size. The bulk action bar stays visible during scrolling. After
confirmation, the header checkbox receives focus once the dialog has finished
restoring focus. The note shortcut focuses the note field. The files page keeps
the existing queue lifetime and confirmation retry behavior.

Web lint, type checking and the production build passed. Vite reported an entry
chunk above 500 kB. Isolated Chrome checks covered both roles, a simulated
missing permission, overview retry and refresh after edits, narrow layouts,
keyboard focus, both themes and file confirmation recovery. Real authentication,
storage and user task completion times remain unverified.

## 2026-12-20 — Navigation and theme cleanup

The sidebar and Workspace links provide page navigation. Removed the command
palette and disabled the notification shortcut. Standard keyboard interaction in
links, forms and dialogs remains available. Both themes use blue for primary
actions and focus. The existing usehooks-ts package handles breakpoint changes,
boolean controls and download cancellation on unmount.

The overview, list and details share the same policy for keeping cached data
after temporary failures. Query retries still respect the attempt limit and
server retry delay.

The workspace check passed. Isolated Chrome checks covered navigation,
breakpoint changes, contrast, editing and uploads. A simulated 503 kept the rows
visible after two retries. A subsequent 403 hid the rows immediately. Manual
retry restored the list. Live services remain unverified.

## 2026-12-20 — TanStack Query options

Keep keys beside their handwritten options in `<domain>.queries.ts` and
`<domain>.mutations.ts`. The generated SDK covers Auth and Files. Customers uses
a session service, so its factories take that dependency explicitly. Routes,
Workspace and screens share the same read definitions.

Adding a domain requires no changes to
[`app/query.client.ts`](../apps/web/src/app/query.client.ts). We removed the
global key unions to keep new operations local. Options still infer data and
mutation inputs. The client checks the shape of `meta.invalidates`. Use named
prefixes because TypeScript no longer checks each key against a domain list.

The HTTP layer classifies errors. Features own notifications and recovery. After
a successful write, the domain updates the affected details before the client
cancels older list reads and awaits scoped invalidation.

Web lint, type checking and the production build passed. Vite reported a 662 kB
entry chunk. An in-memory compiler check rejected incorrect cache writes.
Isolated Chrome checks covered customer edits, bulk status, deletion, Workspace
counts, pagination, field errors, retries and a save that completed after
logout. File checks covered cancellation, download retry and repeating
confirmation without a second transfer. Live authentication and storage remain
unverified.

## CRM foundation

The new PostgreSQL 18 baseline targets empty databases. Bootstrap creates a
protected administrator and a manager role with scoped defaults. A collision
never promotes an existing account. Keep generated artifacts out of Git.

## Account and session lifecycle

Sign-in verifies the current hash and account status again in the transaction
that creates the session. Password reset and suspending access revoke sessions.
Foreground input renews idle time. Background profile reads and token refresh
leave activity and the absolute deadline unchanged. One-use links carry their
secret in the fragment and only a purpose-bound digest is persisted.

## Effective access

[`@starter/access`](../packages/access/src/index.ts) defines action keys,
allowed levels and the protected role key. Its pure rule builder returns a CASL
rule for a valid grant and no rule for missing or incompatible grants. An `OWN`
customer rule matches the current assignee. The API applies these rules through
CASL Prisma. The browser uses them to control navigation and record actions.
Keep database reads, expiry checks, overrides and seed defaults in the API.

Define application actions in a domain file such as
[files.actions.ts](../packages/access/src/files.actions.ts) and include them in
[the catalog](../packages/access/src/actions.ts). The ordered tuple drives the
UI and OpenAPI enum. The API and browser use indexed lookups for grants.

For record-level access, group actions, subject, scope and ownership in a
[domain policy](../packages/access/src/customers.policy.ts). Include its actions
in the catalog and register the policy in
[rules.ts](../packages/access/src/rules.ts). Apply the ownership condition in
the API query filter and browser record check. Only Customers uses `OWN` today.

The API evaluates live grants and exact user exceptions from PostgreSQL. The
protected admin role is permanent. CASL filters compose with business predicates
in Prisma. Recheck administrative changes inside serializable transactions,
retry conflicts and reject losing the last active administrator.

## API and browser access switch

Login and profile expose roles and effective actions. The signed-in shell and
router share a CASL ability. Access changes invalidate scoped data and routes
even when role labels are unchanged. Personal access and session controls remain
available without Workspace. Development panels require VITE_DEVTOOLS=true.

## Employee administration

Administrators manage profiles independently of credentials, status and role
assignments. Issued links are shown once outside the query cache. Reinstating a
deactivated employee requires reviewing access before a new activation.

## Configurable access

Administrators group supported actions into permissions and attach them to
roles. Personal overrides replace the inherited level. Previews show sources and
future access at known deadlines. A shared edit counts linked employees who
could be affected, including those who retain another matching grant.

## Customer records

Customers and Workspace share server-side query options. View and operation
scopes intersect in Prisma. Status counts precede status filtering and stay
inside the statistics scope. For bulk status changes, `customerStatusAction` in
`@starter/access` maps public statuses to archive, restore or update rights. The
browser checks every changed row. The API applies the same rule inside an atomic
transaction and maps database statuses to their public values. The shadcn Date
Picker converts an inclusive local range to a half-open interval of UTC
instants.

## Audit, files and maintenance

Define successful events in a domain file such as
[customers.events.ts](../packages/audit-events/src/customers.events.ts).
[`@starter/audit-events`](../packages/audit-events/src/index.ts) combines the
groups. The API writes the category and entity type from that catalog.

Keep translated events, actions and change summaries in the corresponding
[web label file](../apps/web/src/shared/lib/labels/customers.labels.ts).
TypeScript checks coverage when
[events](../apps/web/src/shared/lib/event.labels.ts) and
[actions](../apps/web/src/shared/lib/action.labels.ts) are assembled. Event
order determines the audit filter order. HTTP failures keep their method and
route, and historical codes without a label remain readable.

Define supported MIME types and extensions in
[`@starter/file-policy`](../packages/file-policy/src/index.ts). The browser
derives the picker filter from this catalog and rejects unsupported types before
hashing. The API checks the type independently. Size limits come from the upload
schema. Signed URLs and stored object verification stay in the API.

Global audit and export are independent of per-record timelines. Exports contain
one filtered page and record their own issuance. The personal file list contains
only ready objects owned by the current employee. Storage retries produce no
duplicate deletion event. The maintenance queue expires links and sessions and
applies bounded, opt-in retention by event category.

## Verification and rollout

The CRM baseline targets an empty PostgreSQL 18 database. Deploy the API and
browser together because the old single-role profile is incompatible. Set the
web origin and seed the initial administrator explicitly. Review recovery access
before rollout. Existing installations require a separate data migration.

With synthetic accounts on isolated PostgreSQL, Redis and RustFS, the built API
rejected reused activation links, cross-owner reads and partial bulk writes. A
failed audit insert rolled back its business transaction. Concurrent changes
preserved an active admin. A repeated upload confirmation returned the same
file, and cleanup retained audit categories without a configured lifetime.
Headless Chrome rendered the production bundle with live API data, including the
personal fallback, forbidden admin route and narrow customer and audit views.
The browser checks exercised employee creation and permission preview. Synthetic
keyboard events moved calendar focus and closed the picker with Escape.
Selecting one day, clearing the filter and navigating back preserved the
expected URL state. Both password formats were exercised against simultaneous
blocking and reset. These smoke checks do not cover a production upgrade or
recovery drill.
