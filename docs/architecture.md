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

Keep customer input lengths in customerLimits and share them between Zod and
native input attributes. Use login.schema.ts for the login schema and
customers.search.ts for URL parsing. Share the field-error mapper between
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

Every domain defines its keys and registers their types in
`api/<domain>.keys.ts`, even for one key with one consumer. Files now follows
this rule. Its mutation key values and behavior are unchanged.
