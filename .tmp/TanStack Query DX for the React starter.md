> Export snapshot. Use the
> [current local plan](../.codex/plans/tanstack-query.md) for implementation.

Make it easy for developers to define a request once and reuse it in a route
loader, a React screen, and a cache update. Adapt the examples to the starter’s
actual features.

# In scope

- Cover the full React Query architecture across Customers, Files, and
  Workspace. Include how loaders and screens share data, how mutations refresh
  the cache, how errors and retries work, and what happens on logout.

- Keep key definitions beside the queries and mutations that own them. Remove
  separate `*.keys.ts` files and `shared/api/query`.

- Update the web AGENTS.md, README, and frontend handbook examples. Record the
  replacement of the old key file rule in the architecture journal.

- Use handwritten query options for this migration. Keep the current SDK
  generator, API contracts, dependencies, and authentication flow.

# Developer experience

**Pass dependencies explicitly.** The Customers route resolves the session’s
service. Pass it to query and mutation factories wherever needed. SDK operations
that already have a client can take just their business inputs.

| Caller       | Example                                                                  |
| ------------ | ------------------------------------------------------------------------ |
| Route loader | `queryClient.prefetchQuery(customerQueries.list(service, search))`       |
| List screen  | `useQuery(customerQueries.list(service, search))`                        |
| Edit dialog  | `useMutation(customerMutations.save(service, id))`                       |
| Detail cache | `queryClient.getQueryData(customerQueries.detail(service, id).queryKey)` |
| File upload  | `useMutation(fileMutations.upload)`                                      |

# Current behavior

Customers uses a mock service per session. The generated SDK covers Auth and
Files. It has no Customer operations to generate options from. The Customers
routes already prefetch the same queries their pages subscribe to. Workspace
reuses the default list for its summary.

The current QueryClient runs list invalidation after the feature updates
customer details. Preserve this order. An old list request could otherwise
replace fresh data after a save.

# Proposed design

**Feature files own keys and options.** Group Customer reads under
`customerQueries` in `customers.queries.ts` and writes under `customerMutations`
in `customers.mutations.ts`. Keep file actions and their keys in
`files.mutations.ts`. Migrate the module exports, routes, screens, dialogs, and
Workspace together. Use named prefixes for groups of keys and the options’
`.queryKey` for individual cache entries.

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
access allows it.

**Refresh after a successful write.** Update or remove affected details first.
Cancel old list reads and await scoped list invalidation through
`meta.invalidates`. A failed mutation must leave the cache intact. Clearing the
cache on logout must prevent late responses from repopulating it.

**Keep retry behavior predictable.** Preserve the 30-second freshness window and
the current focus setting. Retry eligible temporary reads up to twice. Respect
server retry instructions and keep automatic mutation retries off.

## Notifications

The Customer editor already maps validation errors to fields. The list and
detail screens offer a retry when a refresh fails. File downloads have a toast
with a retry action. Adding a global error toast to those flows would repeat the
same failure.

**Keep notifications local.** The feature owns success messages, error feedback,
navigation, and dialog dismissal. Cache updates belong to mutation options and
the QueryClient so they can finish when a screen closes. No global toast
handlers or notification flags are needed.

# Verification

- Check formatting and run the root web lint, typecheck, and build scripts.
  Check for old imports, obsolete examples, and unintended changes to generated
  files.

- Use isolated browser data for Customer create, edit, bulk status, and delete.
  Check list and Workspace refresh, pagination, validation, and retry behavior.
  Each outcome should appear once.

- Check logout during a pending save, and verify that an incoming session cannot
  see the previous session’s data or messages.

- Simulate file cancellation, download retry, and uncertain upload confirmation.
  Retrying confirmation must reuse the file ID without uploading again. Avoid
  live storage and report any checks that could not run.
