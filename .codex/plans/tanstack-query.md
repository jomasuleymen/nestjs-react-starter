# TanStack Query in the CRM

[CRM brief](README.md) · [API contracts](contracts.md) · [Roadmap](roadmap.md)

## Decision

Keep the existing React Query structure for all CRM features. Reuse the shared
QueryClient and keep keys beside each domain’s handwritten query and mutation
options. Replace the Customers mock behind the existing service boundary. Extend
the factories only for new operations and contract changes.

The original migration is recorded in the
[architecture journal](../../docs/architecture.md) and reflected in the
[web instructions](../../apps/web/AGENTS.md), [README](../../apps/web/README.md)
and [frontend handbook](../../docs/frontend-engineering-handbook.md). Preserve
the handwritten options, colocated keys and local notifications. No repeat
migration or global key registry is needed.

## Developer experience

**Pass dependencies explicitly.** The
[Customers route](../../apps/web/src/routes/_protected/customers/route.tsx)
resolves the session’s service. Pass it to query and mutation factories wherever
needed. SDK operations that already have a client can take just their business
inputs.

| Caller       | Example                                                                     |
| ------------ | --------------------------------------------------------------------------- |
| Route loader | `void queryClient.query(customerQueries.list(service, search)).catch(noop)` |
| List screen  | `useQuery(customerQueries.list(service, search))`                           |
| Edit dialog  | `useMutation(customerMutations.save(service, id))`                          |
| Detail cache | `queryClient.getQueryData(customerQueries.detail(service, id).queryKey)`    |
| File upload  | `useMutation(fileMutations.upload)`                                         |

## Current behavior and remaining work

Customers uses a mock service per session. The generated SDK covers Auth and
Files. It has no Customer operations to generate options from. The
[Customers loader](../../apps/web/src/routes/_protected/customers/index.tsx) and
detail route already prefetch the same queries their pages subscribe to.
Workspace reuses the default list for its summary.

The [current QueryClient](../../apps/web/src/app/query.client.ts) runs list
invalidation after the feature updates customer details. Preserve this order. An
old list request could otherwise replace fresh data after a save.

## Apply the pattern to CRM features

**Feature files own keys and options.** Group Customer reads under
`customerQueries` in `customers.queries.ts` and writes under `customerMutations`
in `customers.mutations.ts`. Keep file actions and their keys in
`files.mutations.ts`. Change module exports, routes, screens, dialogs and
Workspace together when replacing the mock. Use named prefixes for groups of
keys and the options’ `.queryKey` for individual cache entries.

**Keep new domains local.** Let options infer query results, cache values, and
mutation inputs. Only `meta.invalidates` needs a shared type in
`app/query.client.ts`. New query and mutation keys require no global
registration. Use named prefixes and keep the lint rule against inline keys.
Classify errors beside `ApiError` in the HTTP layer and narrow errors before
using API fields.

**Share reads.** Keep nonblocking route prefetch and screen subscriptions using
the same options. Include the session scope and validated search or ID in each
key. Forward the abort signal. Keep previous rows visible but disable their
actions during pagination. Workspace must reuse the default list only when
access allows it. Retain the Customers navigation link for readers who lack
statistics.

**Creation dates.** Keep the shadcn Date Picker’s incomplete selection local to
the filter. Commit the [normalized bounds](contracts.md) together in the
existing validated route search. Reuse those strings in the current list key and
SDK request. Apply or clear resets pagination to page 1 and clears selection.
Restore the visible range from search on back navigation.

**Refresh after a successful write.** Update or remove affected details first.
Cancel old list reads and await scoped list invalidation through
`meta.invalidates`. A failed validation or business mutation must leave valid
cache data intact. Evict denied data on access loss. Clearing the cache on
logout must prevent late responses from repopulating it. For a 204 create, skip
the detail cache write and detail navigation. Update the save result type and
[editor callback](../../apps/web/src/modules/customers/features/save-customer/CustomerEditorDialog.tsx)
to handle a successful empty response. Keep the existing mutation factory.

**Keep retry behavior predictable.** Preserve the 30-second freshness window and
disabled refetch on window focus. Retry eligible temporary reads up to twice.
Respect server retry instructions and keep automatic mutation retries off.

### Changes for authenticated data

- Replace the
  [session mock](../../apps/web/src/modules/customers/api/customers.api.ts) with
  SDK calls using `apiClient`, the common error mapper and the loader signal.
  Keep the
  [query](../../apps/web/src/modules/customers/api/customers.queries.ts) and
  [mutation](../../apps/web/src/modules/customers/api/customers.mutations.ts)
  factories. Remove the mock import, fixture map, synthetic delays and demo
  labels once both screens switch. Drop mock-only `networkMode: 'always'` on
  reads. Prevent queued writes replaying under a new login. Preserve the
  [file mutation](../../apps/web/src/modules/files/api/files.mutations.ts)
  behavior.
- Keep the existing service per session. Move the mock’s per-session key
  creation into the SDK-backed service. Reuse the same service on profile
  refresh and create a fresh one on login, including for the same employee. Keep
  the [auth store](../../apps/web/src/modules/auth/model/auth.store.ts) session
  scope unchanged.
- Compare role keys, names and effective action values independently of order.
  On access changes cancel old reads, clear affected data, rebuild the ability
  and invalidate routes. Ignore late results and notifications from a previous
  session or access snapshot, even when the same employee signs in again. Verify
  the active access snapshot before writing a late mutation result. A matching
  session key alone is insufficient after a same-session downgrade. Recheck
  after access mutations, profile refresh, return to the tab and an
  authorization failure. Never keep stale protected data after denial.
- Include all validated filters in the key. Keep route guards ahead of prefetch.
  After a transfer, remove inaccessible details and history, then refresh lists
  and Workspace. Hide the statistics widget when counts are unavailable. Reuse
  the patterns for employee lists, grant previews, audit filters, timelines and
  ready files. Keep activation and reset links out of query data, keys and
  persisted state.
- Use `sessionClient` for login, refresh, logout and public password submission.
  Preserve `runSessionOperation` for cookie changes. Continue parsing critical
  responses against SDK-compatible Zod schemas.

### Notifications

The Customer editor already maps validation errors to fields. The list and
detail screens offer a retry when a refresh fails. File downloads have a toast
with a retry action. Adding a global error toast to those flows would repeat the
same failure.

**Keep notifications local.** The feature owns success messages, error feedback,
navigation, and dialog dismissal. Cache updates belong to mutation options and
the QueryClient so they can finish when a screen closes. No global toast
handlers or notification flags are needed.

## Manual checks during implementation

- Check formatting and run the root web lint, typecheck, and build scripts.
  Check for old imports, obsolete examples, and unintended changes to generated
  files.

- Use isolated browser data for Customer create, edit, bulk status, and delete.
  Check list and Workspace refresh, pagination, validation, and retry behavior.
  Each outcome should appear once.

- Check a grant change and logout during a pending save, and verify that an
  incoming session cannot see the previous session’s data or messages.

- Simulate file cancellation, download retry, and uncertain upload confirmation.
  Retrying confirmation must reuse the file ID without uploading again. Avoid
  live storage and report any checks that could not run.
