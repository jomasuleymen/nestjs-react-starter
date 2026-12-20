# Frontend engineering handbook

This is the working guide for [Starter Web](../apps/web/README.md). Use it when
implementing a feature, reviewing changes or deciding whether to extract a new
file. The repository uses React 19, strict TypeScript, Vite, TanStack Router,
Query v5 and Table, React Hook Form, Zod 4, Zustand, Tailwind and local
shadcn/ui primitives. Hey API generates the Axios SDK.

## How to apply this guide here

- [Choosing files](#2-file-reference),
  [TypeScript](#3-typescript-and-public-contracts),
  [React](#4-react-components-and-hooks) and [state](#5-state-ownership)
- [API](#6-api-clients-and-adapters), [queries](#7-queries-and-keys),
  [mutations](#8-mutations-and-consistency) and
  [routing](#9-navigation-and-rendering)
- [Forms](#10-forms-and-validation), [tables](#11-tables-and-search),
  [uploads](#12-uploads-and-downloads) and
  [sessions](#14-errors-and-session-boundaries)
- [Accessibility](#15-ui-and-accessibility),
  [verification](#verification-in-this-repository) and
  [review](#20-review-checklist)

Start with the closest working example. Paths below are relative to
[apps/web/src](../apps/web/src). The numbered sections also cover possible
future requirements. The Documents examples are illustrative. There is no
Documents backend, tenant model, offline queue or SSR runtime in this starter.

| Decision          | Current implementation                                                                                                                                                                                                                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Screen and access | `routes/_protected/-access.ts` defines the rule for the route and Workspace entry. Check access before prefetching. Keep the server check independent.                                                                                                                                                                 |
| Imports           | Compose domains in `app` and `routes`. Use `@modules/<domain>` for explicit public exports. Only routes can import individual pages via `@modules/<domain>/pages/<Name>Page`. Use relative imports within a domain. Keep `shared` independent of domains.                                                              |
| Naming            | Use PascalCase for components, `useSomething.ts` for hooks and kebab-case for feature folders. Repeat the domain in shared role files such as `customers.queries.ts`. A local subject can own `customer-input.schema.ts` or `login.schema.ts`. Preserve registry, framework and generated names.                       |
| Forms             | [Login](../apps/web/src/modules/auth/features/login/LoginForm.tsx) and [Customer editor](../apps/web/src/modules/customers/features/save-customer/CustomerEditorDialog.tsx) use React Hook Form, `zodResolver` and the full `zod` entry point. Use the same Zod import for URL, environment, storage and HTTP parsing. |
| Session           | `auth.store.ts` coordinates session restoration. `shared/api/http` owns credentials, refresh and error normalization. `app/bootstrap.ts` clears Query state and redirects on invalidation.                                                                                                                             |
| List and detail   | [Customer routes](../apps/web/src/routes/_protected/customers) share options with screens. The SDK service follows the session and current access. Use fictional data because search appears in URLs.                                                                                                                  |
| Writes            | [Customer mutations](../apps/web/src/modules/customers/api/customers.mutations.ts) update exact details. [Query client](../apps/web/src/app/query.client.ts) cancels and invalidates prefixes declared in mutation metadata after success.                                                                             |
| Files             | [Upload service](../apps/web/src/modules/files/api/upload.service.ts) owns hashing, initialization, transfer and confirmation. [FileUploadList](../apps/web/src/modules/files/features/upload/FileUploadList.tsx) owns the queue for one visit.                                                                        |

### Verification in this repository

Run commands from the root with Node 24 and the pnpm version in the root
manifest.

```sh
pnpm generate
pnpm lint --filter=@starter/web
pnpm typecheck --filter=@starter/web
pnpm build --filter=@starter/web
pnpm check
```

Use the scoped checks for local changes and the build for route, path or
bundling work. `pnpm check` covers formatting, lint, type checking and builds.
Turbo schedules generation. For contract work run `pnpm api:generate`, inspect
the SDK changes and run workspace-wide `pnpm typecheck`. Keep Prisma output,
`apps/api/.generated/openapi.json`, `packages/api-client/src/generated` and
`apps/web/src/routeTree.gen.ts` generated and untracked. Never edit them
manually.

Only add tests on explicit request. Sections 17–18 describe risk-based checks
and optional tooling. There is no workspace test script. Get approval for
dependencies and public contract changes. Verify browser flows with isolated
data. The Files screen performs real writes when connected to a backend.

The customer dialog confirms discard on close and history navigation. Full
reloads discard the demo session and draft. Keep account changes in another tab
free to reload the document and clear private state.

# 1. Choose the smallest implementation

Start from a user action. Identify where the authoritative data lives, what
changes, and how the user recovers from failure. Choose the smallest set of
components and functions that can express those decisions.

| Situation               | Start with                                                  | Extract when                                                         |
| ----------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------- |
| Static help screen      | One component                                               | Sections gain independent behavior or reuse                          |
| Read-only detail        | Component and one query definition                          | A loader or second consumer needs the same options                   |
| Filtered list           | Validated URL inputs and a list query                       | Sorting, selection or column rendering becomes independently complex |
| Rename dialog           | Form, mutation and explicit cache update                    | A second surface needs the same mutation policy                      |
| Shared create/edit flow | Shared fields with separate create/update payloads          | Rules or lifecycles diverge enough to warrant separate forms         |
| Cancellable upload      | SDK operation, progress adapter if needed, local controller | Work spans multiple requests, files or screens                       |
| Approve a request       | Confirm action, server mutation and reconciliation          | Approval requires a sequence, validation or conflict recovery        |
| Live dashboard          | Initial snapshot and one scoped subscription                | Connections need sharing, reconnect or event sequencing              |
| Reusable client         | Generated request functions with per-service configuration  | Consumers need independent credentials or lifecycles                 |

**Extraction test.** Describe the new unit in one sentence. Name the caller, the
responsibility it hides and a test or change that becomes easier. If the only
benefit is following a template, keep the code together. A single consumer can
justify extraction when it isolates a hard algorithm, a security boundary or a
complex lifecycle.

# 2. File reference

These are options. A feature rarely needs all of them. A small module can expose
several related definitions from a single file.

## Data and workflows

| Candidate         | Create for                                                                                             | Leave out when                            |
| ----------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| `*.api.ts`        | A handwritten endpoint or adapter for progress, binary data, unusual serialization or transport errors | SDK already provides a suitable operation |
| `*.queries.ts`    | Query keys, reusable options, resource freshness and fetching                                          | The domain has no queries                 |
| `*.mutations.ts`  | Mutation keys, options, server writes and cache effects                                                | The domain has no mutations               |
| `*.service.ts`    | A multi-step use case with sequencing, compensation or cleanup                                         | It would only forward arguments           |
| `*.repository.ts` | A stable interface over genuinely interchangeable persistence sources                                  | It would duplicate a REST SDK             |
| `*.client.ts`     | Configuring transport, headers, interceptors and lifecycle once per service                            | Setup already exists                      |
| `*.manager.ts`    | Long-lived queues, connections, subscriptions or concurrency budgets                                   | Component lifetime is sufficient          |
| `*.events.ts`     | Typed event contracts and event-to-cache rules                                                         | One callback handles a single event       |
| `*.worker.ts`     | CPU-intensive tasks that profiling shows block the main thread                                         | Work is mainly waiting on HTTP            |

## Domain and data shapes

**Only create `types.ts` and `mappers.ts` where they are actually needed.** Keep
the first local type or conversion close to its use. A generated DTO can be the
application's read model if its shape fits.

| Candidate         | Create for                                                                     | Common mistake                              |
| ----------------- | ------------------------------------------------------------------------------ | ------------------------------------------- |
| `*.types.ts`      | Shared types with meaning independent of any single component                  | Copying generated DTO fields by hand        |
| `*.mappers.ts`    | Meaningful transformations between response, form and command representations  | Converting an object into an identical copy |
| `*.schema.ts`     | Runtime parsing of search params, inputs, persisted state or external messages | Assuming TypeScript validates runtime data  |
| `*.validation.ts` | Cross-field rules or non-schema checks shared by workflows                     | Maintaining the same rule in two validators |
| `*.policy.ts`     | Decisions such as which transitions are available                              | Treating a hidden button as authorization   |
| `*.constants.ts`  | Shared limits, defaults or literal sets with an owner                          | Collecting unrelated literals               |
| `*.selectors.ts`  | Reusable pure projections over data                                            | Storing calculated values separately        |
| `*.store.ts`      | Shared client-only state with explicit reset rules                             | Mirroring server records                    |
| `*.reducer.ts`    | Related state transitions with meaningful invariants                           | Adding actions to manage a single flag      |
| `*.format.ts`     | Shared locale-aware display transformations                                    | Mixing display strings into transport data  |

## Components, navigation and support

| Candidate                        | Useful responsibility                                                            |
| -------------------------------- | -------------------------------------------------------------------------------- |
| `DocumentPage.tsx`               | Compose the screen, coordinate actions and define screen-level states            |
| `DocumentTable.tsx`              | Display data and expose events with typed props                                  |
| `RenameDialog.tsx`               | Own one interaction, focus, submission and close behavior                        |
| `DocumentForm.tsx`               | Manage fields, validation and editable draft                                     |
| `useUpload.ts`                   | Coordinate progress, cancellation, cleanup and React state                       |
| `*.columns.tsx`                  | Define a complex column set with cell rendering and stable identifiers           |
| `*.search.ts`                    | Validate URL inputs and normalize defaults when the route becomes crowded        |
| Route file                       | Connect parameters, guards, loaders, page and error boundaries                   |
| `*.variants.ts`                  | Share styling variants when the component has several consumers or slots         |
| `*.test.ts(x)`                   | Verify rules, interactions and regressions                                       |
| `*.fixtures.ts`, `*.handlers.ts` | Build synthetic data and model network responses for tests                       |
| `*.stories.tsx`                  | Exercise reusable UI states in isolation when the team uses a component workshop |
| `index.ts`                       | Publish a deliberate set of public exports at a real boundary                    |

**Promotion rule.** Start with the smallest owner. Share a component when
consumers agree on its semantics and likely changes. Two visually similar status
badges with different business rules can share a visual primitive while keeping
their status mappings separate.

# 3. TypeScript and public contracts

- Enable strict checking. Consider `noUncheckedIndexedAccess` and
  `exactOptionalPropertyTypes` based on migration cost. Narrow unknown values
  before using them.

- Use named exports for ordinary modules. Prefer declarations for exported
  functions and arrows for callbacks. Follow framework conventions where
  required. Use type-only imports for type dependencies.

- Name actions with verbs such as `archiveDocument`. Use `onArchive` for
  callback props and `handleArchive` for handlers. Use `canArchive` for
  capability and `isArchiving` for operation state.

- Prefer inference for local values and TanStack options. Add explicit input
  types and annotate public returns where a stable contract matters. Avoid broad
  generic return annotations that erase inferred fields.

- Use a discriminated union when flags could describe impossible states. Prefer
  literal unions for closed choices and a typed lookup with `satisfies` for
  exhaustive mappings.

- Use `unknown` in catch blocks. Avoid non-null assertions and double casts to
  bypass a contract mismatch. Keep unavoidable interop casts at one documented
  boundary.

- Distinguish omitted fields, empty strings, zero and explicit nulls. For PATCH,
  preserve the API's documented distinction between unchanged and cleared.

- Avoid blind spreading of form values into write commands. Explicitly select
  writable fields. Keep identity and server-managed permissions outside form
  payloads.

- Use a named parameter object when arguments have ambiguous order, optional
  values or an evolving contract. A single resource identifier can stay
  positional.

```ts
type UploadState =
  | { status: 'idle' }
  | { status: 'sending'; percent: number | null }
  | { status: 'processing'; jobId: string }
  | { status: 'done'; documentId: string }
  | { status: 'cancelled' }
  | { status: 'failed'; message: string };

type DocumentDraft = { title: string; notes: string };

function toCreateInput(draft: DocumentDraft) {
  return {
    title: draft.title.trim(),
    notes: draft.notes.trim() || null,
  };
}
```

Here an empty note means no note on creation. For updates, check dirty fields
first. Reusing this conversion for PATCH could clear a previously saved note.

## Functions, objects and classes

Use named functions for stateless operations. A namespace import such as
`import * as documentsApi from './documents.api'` provides grouped autocomplete.
Use plain objects for related option factories. Use a factory when each client
needs its own injected dependencies. A class becomes useful when an instance
owns state, resources and explicit methods such as `start()`, `cancel()` and
`dispose()`. Ensure methods that depend on `this` remain bound when passed as
callbacks.

Expose a small public API to other domains. A consumer should be able to use a
query or screen without importing its private adapters. Keep dependencies
acyclic. When two domains depend on each other, move coordination to the caller
that owns the joint workflow or introduce a narrow contract.

# 4. React components and hooks

## Decide where code belongs

| Task                                                | Preferred implementation                               |
| --------------------------------------------------- | ------------------------------------------------------ |
| Filter loaded values for display                    | Pure calculation during render or query selector       |
| Submit a form or start a download                   | Event handler                                          |
| Subscribe to a browser event or external connection | Effect with cleanup                                    |
| Reset local state when the identity changes         | Key the relevant subtree or explicitly reset the draft |
| Coordinate several UI states                        | Local reducer or custom hook                           |
| Read server data                                    | Query options and a query hook                         |
| Share a domain rule with tests and non-React code   | Pure function                                          |
| Share markup with independent content               | Composition using children or named slots              |

Keep render pure and hooks unconditional. Structure components so that inputs,
hook calls, derived values, handlers and rendered states are easy to scan.
Prefer an early return for genuinely exclusive states. Keep background errors
visible alongside usable data.

Use controlled components when another owner must coordinate the value. Prefer
local state for isolated interactions. Give controls accessible names. Keep each
row's identity stable through filtering and sorting. Use explicit button types
inside forms.

```tsx
type DocumentRowProps = {
  id: string;
  title: string;
  canRename: boolean;
  onRename: (id: string) => void;
};

export function DocumentRow({
  id,
  title,
  canRename,
  onRename,
}: DocumentRowProps) {
  return (
    <li>
      <span>{title}</span>
      {canRename && (
        <button
          type="button"
          aria-label={`Rename ${title}`}
          onClick={() => onRename(id)}
        >
          Rename
        </button>
      )}
    </li>
  );
}
```

Extract a hook when it expresses a reusable interaction or coordinates a
lifecycle. A hook returning only `useQuery(documentQueries.detail(...))` offers
little if callers also need the options in loaders and prefetching. A hook that
owns a debounced draft, URL updates and reset handling can be valuable.

# 5. State ownership

| Value                             | Owner                                    | Reset trigger                                    |
| --------------------------------- | ---------------------------------------- | ------------------------------------------------ |
| Document and list responses       | Query cache                              | Invalidation, eviction, session transition       |
| Page, filters, sort, selected tab | Validated URL if shareable               | Navigation and explicit filter changes           |
| Unsaved text                      | Form or local state                      | Successful save, user discard or identity change |
| Expanded row, open menu           | Nearest component                        | Interaction or unmount                           |
| Shared theme or locale            | Provider or preference store             | Preference change                                |
| Active uploads across routes      | App-scoped manager with subscription     | Terminal cleanup or end of session               |
| Derived totals and permissions    | Pure selectors over authoritative inputs | Recomputed when inputs change                    |
| Imperative controller or timer    | Ref or lifecycle owner                   | Completion, cancellation or cleanup              |

Keep one owner for each fact. A server record and a dirty draft are different
facts. Capture a baseline version when editing and reconcile conflicts if the
server changes while the user types. Keep refs for values that do not drive
rendering. Add a client store only when the actual subscription, sharing or
persistence requirements justify it.

# 6. API clients and adapters

## Contract workflow

1. The backend supplies a reproducible OpenAPI document with stable operation
   IDs, explicit request and response shapes, pagination, errors and
   authentication requirements.

2. Generate types and operations once in a framework-independent package such as
   `@starter/api-client`. Pin the generator and plugins. Keep handwritten setup
   outside any directory that generation cleans.

3. Configure the selected transport once per backend. Define credentials, base
   URL, correlation IDs, timeouts and consistent error behavior. Inject
   request-specific context for SSR.

4. Consume the SDK directly when it delivers the data shape and behavior the
   caller needs. Normalize envelope handling centrally when possible. Add a
   local adapter for a genuine mismatch.

5. Verify the contract in CI. Use one authoritative generation path. If
   generated output is committed, regenerate and verify both changed and new
   files. Otherwise build the client before type-checking dependents.

## When to use which integration

| Requirement                                            | Choice                                                             |
| ------------------------------------------------------ | ------------------------------------------------------------------ |
| Standard HTTP requests, few special needs              | Hey API with Fetch is a reasonable starting point                  |
| Existing Axios interceptors or browser upload progress | Hey API with Axios, with the adapter verified in target browsers   |
| Typed SDK shared by React and non-React consumers      | Keep framework adapters in a separate entry point or consuming app |
| Automatic endpoint-level query definitions             | Hey API's TanStack plugin if its keys and behavior match the app   |
| Domain-wide invalidation and richer workflows          | Handwritten option factories around the generated SDK              |
| Several APIs                                           | Separate configurations for credentials, error shapes and versions |

Use one query key strategy per resource. The examples below use handwritten
options. If a generated query plugin already works well, reuse its keys and
functions consistently. Avoid introducing two caches for the same resource
during migration.

## Transport contract

In Starter the generated SDK provides compile-time DTOs. At runtime,
[`parseResponse`](../apps/web/src/shared/api/http/response.schema.ts) rejects
malformed results before the store, browser or upload queue acts on them.
[`auth.schemas.ts`](../apps/web/src/modules/auth/model/auth.schemas.ts) checks
the user ID, login, roles and effective actions. Login and refresh require a
nonempty access token.
[`files.schemas.ts`](../apps/web/src/modules/files/model/files.schemas.ts)
checks HTTP(S) URLs, headers and timestamps. Completion must return the
requested ID with READY status. A download URL must refer to that same file.

For an awaited submit call `applyApiFormErrors` with an ordered list of allowed
fields. For mutation errors use `useApiFormErrors` after the disabled fieldset
becomes available. Authentication failures stay at form level. Keep a single
source of field lengths through the generated DTO schemas exported by
`@starter/api-client`. Use only `ApiError.toJSON()` for diagnostics. Keep
transport exceptions, credentials, signed links and arbitrary response bodies
out of logs.

A successful read resolves to the actual value. A failed operation rejects with
a meaningful error. Verify SDK result mode and error behavior, particularly with
interceptors. Convert error envelopes in one place. A 204 write can resolve
without data. A query expecting a record should explicitly model absence or
throw a suitable error.

Keep cancellation, HTTP status, application code, safe message and correlation
ID distinguishable. Preserve headers for ETags, pagination, rate-limit handling
or signed downloads where required. Keep navigation, toast messages and cache
writes outside transport. Test cancellation and malformed success responses as
well as HTTP errors.

# 7. Queries and keys

## Design keys around cache operations

Customers groups keys as `['customers', scope, 'list', search]` and
`['customers', scope, 'detail', id]`. The session service supplies an opaque
scope. The list route selects canonical search fields in `loaderDeps`. Its
loader prefetches without blocking the screen. During page transitions, old rows
keep their original labels and become inert. Key the screen by scope to discard
old rows, selections and drafts on identity change.

Use `meta: { invalidates: [customerKeys.lists(service.scope)] }` for the shared
list refresh. The domain updates individual details first. The QueryClient then
cancels any older list requests and awaits invalidation after success.

Keep key builders beside their options. Let TypeScript infer data and inputs
from the query and mutation functions. New domains need no global key
registration. The [QueryClient](../apps/web/src/app/query.client.ts) types
`meta.invalidates` as a list of query keys. Use named prefixes to avoid typos in
those keys. Pass a service explicitly when a query depends on it.

Start with the invalidation you need. For a rename, refresh every filtered list
for the current tenant and update one detail. For a tenant switch, isolate all
private queries. This leads to a hierarchy with the tenant first, then resource,
view and parameters.

The following examples assume a typed adapter called `api` that accepts the
arguments shown, forwards the signal, rejects on errors and returns unwrapped
values. Replace the adapter signatures with the actual generated SDK operations
when they already fit. Examples omit project imports and assume a modern
TanStack Query v5 release.

```ts
// api/documents.queries.ts
import { queryOptions } from '@tanstack/react-query';

export type Filters = Readonly<{
  page: number;
  pageSize: number;
  sort: 'title' | 'updated';
  status?: 'active' | 'archived';
}>;

export const documentKeys = {
  all: (tenant: string) => ['tenant', tenant, 'documents'] as const,
  lists: (tenant: string) => [...documentKeys.all(tenant), 'list'] as const,
  page: (tenant: string, filters: Filters) =>
    [...documentKeys.lists(tenant), 'page', filters] as const,
  infinite: (tenant: string, filters: Omit<Filters, 'page'>) =>
    [...documentKeys.lists(tenant), 'infinite', filters] as const,
  detail: (tenant: string, id: string) =>
    [...documentKeys.all(tenant), 'detail', id] as const,
};

export const documentQueries = {
  list: (tenant: string, filters: Filters) =>
    queryOptions({
      queryKey: documentKeys.page(tenant, filters),
      queryFn: ({ signal }) => api.listDocuments(tenant, filters, signal),
    }),
  detail: (tenant: string, id: string) =>
    queryOptions({
      queryKey: documentKeys.detail(tenant, id),
      queryFn: ({ signal }) => api.getDocument(tenant, id, signal),
    }),
};
```

Use serializable inputs with canonical defaults. Normalize unordered lists only
if order has no meaning to the server. Include other inputs such as locale,
workspace, projection or permission scope when they change the response. Never
put tokens, files, signals, callbacks or secret search values in keys. For
sensitive searches, design an opaque server-issued lookup identifier or a
strictly scoped, non-persisted lookup flow.

## Reuse the same definition

```ts
import { noop, useQuery } from '@tanstack/react-query';

const detail = documentQueries.detail(tenant, id);

// In a component
const result = useQuery(detail);

// In the relevant loader, hover handler or cache operation
await queryClient.query({ ...detail, staleTime: 'static' });
void queryClient.query(detail).catch(noop);
const cached = queryClient.getQueryData(detail.queryKey);
```

These lines demonstrate separate call sites. Avoid calling all of them in
sequence. Use the options-derived key for typed cache reads. Use a prefix for
invalidation and an exact match when related subqueries should remain untouched.
Type inference for heterogeneous multi-query reads is more limited.

| Case                              | Recommended behavior                                                                                                                  |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| ID missing                        | Render a child when ready or use a conditional query with `skipToken` or `enabled`. Manual refetch cannot execute a skipped function. |
| Same data, different presentation | Apply `select` at the consumer. Keep the shared cache shape stable.                                                                   |
| Independent panels                | Fetch in parallel. Use `useQueries` for a dynamic collection or a batch endpoint for large sets.                                      |
| Dependent requests                | Start the dependent query only when prerequisites exist. Consider backend aggregation if latency matters.                             |
| Finite pagination                 | Put the page in the key. Keep previous data only across safe transitions within the same scope.                                       |
| Infinite pagination               | Use `infiniteQueryOptions`, a distinct key, initial page parameter and next-cursor rule. Bound retained pages if needed.              |
| Hover prefetch                    | Reuse the same options. Prefetch probable destinations where the payload cost is justified.                                           |
| Background refresh fails          | Show the last good data, its age when relevant and a retry action.                                                                    |
| Expensive reference data          | Set freshness from expected change frequency and the cost of serving stale data.                                                      |
| User-triggered refresh            | Refetch the active view or invalidate the intended prefix. Avoid synthetic timestamp keys.                                            |

**Freshness.** `staleTime` expresses how long data may be reused as fresh.
`gcTime` controls retention of inactive queries. Decide these independently. Set
retry policy by failure type. Bound transient retries, respect rate-limit
guidance and avoid automatic retries for invalid inputs, denied access and
cancellation. Pass the provided signal through each cancellable transport call.
Verify cancellation behavior separately for Suspense paths before relying on it.

# 8. Mutations and consistency

## Write the cache policy once

```ts
// api/documents.mutations.ts
import { mutationOptions } from '@tanstack/react-query';
import { documentKeys, documentQueries } from './documents.queries';

const renameKey = (tenant: string) =>
  [...documentKeys.all(tenant), 'rename'] as const;

type RenameInput = { id: string; title: string; version: string };

export const documentMutations = {
  rename: (tenant: string) =>
    mutationOptions({
      mutationKey: renameKey(tenant),
      mutationFn: (input: RenameInput) => api.renameDocument(tenant, input),
      meta: { invalidates: [documentKeys.lists(tenant)] },
      onSuccess: async (saved, input, _snapshot, { client }) => {
        const key = documentQueries.detail(tenant, input.id).queryKey;
        await client.cancelQueries({ queryKey: key, exact: true });
        client.setQueryData(key, saved);
      },
    }),
};
```

This example assumes the server returns the full current detail, writes to the
same record are coordinated and the callback belongs to the active session. When
an endpoint returns a partial projection, invalidate the detail or merge only
verified fields. Prevent late responses from an old session updating a live
cache. The fourth callback argument supplies the client on recent Query v5
releases. On older versions pass a client into the factory.

```tsx
const rename = useMutation(documentMutations.rename(tenant));

function handleSave(input: RenameInput) {
  rename.mutate(input, { onSuccess: closeDialog });
}
```

Keep invalidation and other correctness-critical behavior on the mutation
definition. Keep notifications, navigation and dialog dismissal in per-call
callbacks while the caller remains mounted. They can be skipped after unmount or
consecutive calls. Use `mutateAsync` with explicit rejection handling when a
caller needs a promise for each operation. Spreading options and replacing
`onSuccess` silently removes the original callback.

## Decide what changes

| Operation            | Detail cache                                                    | Other caches and UI                                                     |
| -------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Create               | Seed only a complete matching response                          | Refresh lists, counts and affected parent                               |
| Rename or edit       | Update full detail or invalidate                                | Refresh filtered lists whose membership or order might change           |
| Archive or restore   | Reflect the new state                                           | Refresh both active and archived views                                  |
| Delete               | Coordinate leaving the active detail and remove its stale entry | Refresh lists and counts. Handle a now-empty last page                  |
| Move                 | Update parent reference if authoritative                        | Refresh source and destination, breadcrumbs and counts                  |
| Bulk change          | Apply only confirmed successes                                  | Show failed IDs with reasons and retry only eligible failures           |
| Change permissions   | Recompute access and clear obsolete private state               | Recheck visible navigation, active routes and cached resources          |
| Async job            | Treat acceptance and completion separately                      | Poll or subscribe until terminal status, then refresh outputs           |
| Timeout after submit | Outcome may be unknown                                          | Reconcile with a status endpoint or idempotency key before resubmission |

## Concurrency and optimistic updates

- Use a mutation key to classify writes and observe pending work. It does not
  deduplicate requests. Use a per-record in-flight guard or mutation scope when
  ordering matters. Backend versions or ETags protect against other tabs and
  users.

- For a reversible action, cancel relevant reads, snapshot affected data, apply
  an immutable change, restore only the failed change and reconcile on
  settlement. With overlapping writes, restoring a whole snapshot may erase a
  newer success. Serialize, track revisions or maintain pending overlays.

- Prefer server confirmation for approvals, access changes and irreversible
  operations. For a duplicate-sensitive action, the backend should enforce
  idempotency. Reuse the same key for retries of the same intent.

- Await invalidation when the interaction must remain pending during refresh.
  For an independent background refresh, let the user continue and surface any
  later synchronization failure separately.

- Treat a successful write followed by a failed refresh as two outcomes. Avoid
  inviting a duplicate write purely because a subsequent read failed.

# 9. Navigation and rendering

Router owns URL interpretation and navigation. Query owns remote resource
caching. Pass the same browser QueryClient through the router context and React
provider. Keep loaders safe to run during preloading.

```tsx
// Illustrative typed route. The matching path and context are project-defined.
export const Route = createFileRoute('/documents/$documentId')({
  loader: ({ context, params }) =>
    context.queryClient.query({
      ...documentQueries.detail(context.tenant, params.documentId),
      staleTime: 'static',
    }),
  component: DocumentScreen,
});

function DocumentScreen() {
  const { tenant } = Route.useRouteContext();
  const { documentId } = Route.useParams();
  const { data } = useSuspenseQuery(documentQueries.detail(tenant, documentId));
  return <DocumentView document={data} />;
}
```

- Validate search inputs. Clamp page sizes, recognize sort fields, reject
  unsupported values and normalize defaults. Use only data-affecting search
  fields in `loaderDeps`. A change in compact view mode should not reload
  identical data.

- Use `staleTime: 'static'` when cached data is acceptable. For a
  freshness-critical route, explicitly choose a freshness-aware fetch or
  revalidation policy. Provide loading, error, retry and missing-resource
  boundaries.

- Use replace navigation for noisy intermediate search changes. Preserve useful
  history for committed navigation. Avoid leaking private filters through URLs,
  browser history or referrers.

- Restore the session before evaluating protected routes. Preserve only
  validated return destinations. Handle direct navigation, browser back/forward
  and permissions changing while a screen is open.

- If a loader prefetches private data, include identity in its lifecycle.
  Refresh router context and invalidate affected route matches when tenant or
  session changes.

| Rendering mode | Good fit                                           | Main operational concern                                                       |
| -------------- | -------------------------------------------------- | ------------------------------------------------------------------------------ |
| SPA            | Authenticated internal workflows                   | Startup cost, routing fallback and session restoration                         |
| SSR            | Public dynamic content needing first-response HTML | Per-request clients, safe serialization, hydration and private cache isolation |
| SSG            | Stable public pages                                | Rebuild policy, content changes and avoiding embedded secrets                  |

For SSR, give each request its own private cache and credentials. Dehydrate only
data safe to send to that browser. Keep server and client key inputs consistent
and use supported serialization. Avoid placing user-specific responses in shared
edge caches.

# 10. Forms and validation

Use local state for a simple input. Use React Hook Form for submitted drafts
with validation, field errors or a submission lifecycle. Keep a debounced filter
draft local until its normalized value becomes URL state.

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const renameSchema = z.object({ title: z.string().trim().min(1).max(100) });

function RenameForm({ save }: { save: (title: string) => Promise<void> }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { title: '' },
    resolver: zodResolver(renameSchema),
  });

  const submit = handleSubmit(async ({ title }) => {
    try {
      await save(title);
    } catch {
      setError('root', {
        type: 'server',
        message: 'Не удалось сохранить название.',
      });
    }
  });

  return (
    <form
      noValidate
      onSubmit={(event) => void submit(event)}
      aria-busy={isSubmitting}
    >
      <label htmlFor="title">Название</label>
      <input
        id="title"
        required
        {...register('title')}
        readOnly={isSubmitting}
        aria-invalid={!!errors.title}
        aria-describedby={errors.title ? 'title-error' : undefined}
      />
      {errors.title && (
        <p id="title-error" role="alert">
          {errors.title.message}
        </p>
      )}
      {errors.root && <p role="alert">{errors.root.message}</p>}
      <button type="submit" disabled={isSubmitting}>
        Сохранить
      </button>
    </form>
  );
}
```

In application code use `FormField`, `Input` and `Button` for these controls.
The example assumes the caller closes the dialog after success. Use `register`
for native inputs. Use a controlled field adapter only when a widget needs it.
Subscribe to the smallest useful form state. Avoid copying errors and pending
flags into local state.

- Supply editable defaults only. Derive the draft from `z.input<typeof schema>`
  and the submitted shape from `z.output<typeof schema>` when they differ. Use
  resolver inference where possible. Keep IDs, permissions and version metadata
  outside the draft.
- In login, use generated length constraints. Trim the login and preserve the
  password verbatim. Keep rejected credentials at form level. Do not put
  credentials into Query keys, mutation variables, URLs or persisted drafts.
- In Customers, `save.mutate` starts work and returns immediately. Use
  `save.isPending` through cache reconciliation. For an awaited submit like
  login use `isSubmitting`. Keep the submit button and Enter on the same
  handler.
- Use `useApiFormErrors(save.error, setError, fields)` for mutation validation.
  Pass allowed paths in focus order. Focus the first known error after controls
  become available. Show unmatched failures under `errors.root`. Keep a dirty
  draft on failure and ask before discarding it.

| Case                         | Decision                                                                                                    |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Create                       | Initialize explicit defaults, trim at the agreed boundary and submit only allowed fields                    |
| Edit                         | Capture initial values and version once. Preserve dirty fields during refetch and offer conflict resolution |
| Create and edit share fields | Reuse controls. Keep command mapping and permissions separate where they differ                             |
| Conditional section          | Decide whether hidden values are preserved, cleared or omitted from submission                              |
| Dynamic rows                 | Use stable row IDs. Preserve corresponding field errors when rows move                                      |
| Async uniqueness check       | Debounce, cancel or ignore stale answers and revalidate on the server                                       |
| Multi-step wizard            | Validate each step for navigation and the complete payload for submission. Define draft retention           |
| Autosave                     | Order writes per record, handle conflicts, distinguish saving, saved and failed states                      |
| Partial update               | Send dirty fields only when the API supports PATCH semantics. Handle explicit clear separately              |
| Server validation            | Map recognized fields, show an accessible summary for unmatched issues and keep user input                  |

Import `{ z }` from `zod`. Use `parse` when invalid input must stop the
operation and `safeParse` when the caller can recover. Use schema fallbacks only
for explicitly optional or recoverable values such as list defaults. Keep
editable input types separate from parsed output when coercion changes shapes.
Validate cheap format rules locally. Run expensive async checks only after
prerequisites pass. Submit the intended normalized output explicitly.

A successful save establishes a new baseline. Do not reset the form after a
failed submission. When the user navigates away, protect meaningful unsaved
work. Ensure keyboard submit and button submit follow the same code path.

# 11. Tables and search

In Customers, a change of query key resets selection while the controls remain
mounted. The page keeps the previous rows and their original labels together
during a transition. Make those rows inert and guard pagination and sorting
handlers while waiting. A successful bulk update returns focus to the header
checkbox when the table remains present. Resetting empty filters focuses search.

TanStack Table can manage table behavior while the router stores shareable
filters and Query stores remote rows. Control only the state the rest of the
application needs.

- Use client filtering and sorting for a fully loaded, reasonably sized
  collection. For server pagination, keep filtering and sorting server-side too.
  Otherwise users may search only the visible page.

- For server-driven tables, use the appropriate manual modes and provide
  row/page counts when available. Convert zero-based UI indexes to the server
  convention in one place. Reset pagination when filters or page size change.

- Use stable column IDs and actual resource IDs for rows. Keep complex cell
  renderers in components. Keep column definitions stable where the table
  benefits.

- Debounce draft search independently from committed filters. Render distinct
  states for an empty dataset and no matching results. Provide a way to clear
  filters.

- When retaining the previous page during transition, signal that it is stale
  and prevent actions that rely on the new page. Clear previous rows across
  security contexts.

- For cross-page selection, store selected IDs explicitly. For “select all
  matching,” use a server-supported filter snapshot and exclusions. Show the
  affected count and reconfirm if the filter changes.

- For export, distinguish visible page, explicit selection and all matching
  results. Apply server authorization to the entire export. Use an asynchronous
  job for large outputs. Treat spreadsheet formulas in user-controlled CSV
  values according to the export security policy.

# 12. Uploads and downloads

The owner of an upload decides when to stop it. The transport accepts a signal.
A service coordinates multiple requests. A hook or manager tracks progress and
connects it to the UI.

| Scenario                    | Implementation                                                                                                 |
| --------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Single file, no progress    | Generated multipart operation and mutation                                                                     |
| File with progress          | Translate transport events into bytes or optional percentage in an adapter                                     |
| Cancel when dialog closes   | One controller per attempt, owned by the dialog or its hook                                                    |
| Several independent uploads | Map upload IDs to controllers, track progress separately and bound concurrency                                 |
| Continue across navigation  | Session-scoped queue with cleanup on logout                                                                    |
| Presigned object upload     | Obtain URL, transfer with an isolated client, finalize with backend, reconcile failures                        |
| Resumable upload            | Persist approved session identifiers and acknowledged parts, verify on resume and clean up abandoned sessions  |
| Large download              | Prefer authorized streaming or short-lived links when supported. Avoid buffering the entire file unnecessarily |

## Presigned transfers in Starter

The page starts at most three uploads at once. Each attempt owns its controller.
Pending rows retain a File. Terminal rows retain only display metadata and a
result. The browser reports progress during transfer and a separate phase during
confirmation. Removing a queued item sends no request.

1. Validate locally using the generated constraints. Compute the optional
   checksum and request an upload URL through `apiClient`.
2. PUT the file with the required headers through plain Axios. Forward the
   signal. Keep application authorization out of storage requests.
3. Before confirmation, a failed transfer with a known file ID triggers
   best-effort cleanup. After confirmation starts, a lost response may mean the
   file was committed. Do not issue a compensating delete on an ambiguous
   outcome. The UI offers **Повторить подтверждение** for a network error,
   timeout, malformed completion or 5xx. The API accepts the same ID again and
   returns an existing READY record. Keep that ID only for the current visit. Do
   not restart the transfer. Abort the PUT after 60 seconds without progress,
   resetting the timer on each progress event.
4. Leave the page to abort outstanding transfers. Treat cancellation as a
   neutral result. Release the File and progress callback on settlement. Keep
   completed server files until the user explicitly confirms deletion.

The queue belongs to `useFileUploadQueue`. Each active row owns its upload
controller. `useFileDownload` cancels preparation of a signed link on user
request or unmount. After the browser starts the download its own controls take
over. The public `downloadFile` helper still initiates the browser action.

## Single-file cancellation

The following alternative applies only to a direct multipart endpoint. The
starter uses the presigned flow above.

Assume a generated Axios operation called `sendDocument` with a multipart field
named `file`. Verify the actual generated options. When the total is unknown,
use indeterminate progress.

```ts
type UploadInput = {
  file: File;
  signal: AbortSignal;
  onProgress: (percent: number | null) => void;
};

async function uploadDocument({ file, signal, onProgress }: UploadInput) {
  const response = await sendDocument({
    body: { file },
    signal,
    throwOnError: true,
    onUploadProgress: ({ progress }) =>
      onProgress(progress == null ? null : Math.round(progress * 100)),
  });
  return response.data;
}
```

A caller can pass this adapter as a mutation function. For one active upload per
hook, the following pattern blocks duplicate starts and cancels on unmount. It
assumes an error classifier that recognizes the actual client's cancellation
errors.

```tsx
function useDocumentUpload() {
  const active = useRef<AbortController | null>(null);
  const [percent, setPercent] = useState<number | null>(null);
  const upload = useMutation({ mutationFn: uploadDocument, retry: false });

  useEffect(
    () => () => {
      const current = active.current;
      active.current = null;
      current?.abort();
    },
    [],
  );

  function start(file: File) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setPercent(null);
    upload.mutate(
      {
        file,
        signal: controller.signal,
        onProgress(value) {
          if (active.current === controller && !controller.signal.aborted) {
            setPercent(value);
          }
        },
      },
      {
        onSettled() {
          if (active.current === controller) active.current = null;
        },
      },
    );
  }

  return {
    start,
    cancel: () => active.current?.abort(),
    percent,
    isPending: upload.isPending,
    cancelled: upload.isError && isCancellation(upload.error),
    error:
      upload.isError && !isCancellation(upload.error) ? upload.error : null,
  };
}
```

This example covers local upload controls. Put shared invalidation in the
mutation options when the server confirms registration. Avoid displaying a
global error toast for cancellation. Give the user a separate processing state
if the server scans files after transfer. A cancelled connection can leave a
completed object or partial upload on the server. Use the backend's abort or
cleanup contract and reconcile uncertain results.

Avoid sending application credentials to a presigned storage host. Use only the
headers required by the signature. Let the browser construct multipart
boundaries. Keep signed links out of logs. Revoke temporary object URLs after
use. Exclude file objects and callbacks from persisted mutations. Set
appropriate retention for large upload variables and clear completed references.

# 13. Real-time and offline behavior

- Choose polling for occasional updates, server-sent events for a one-way stream
  when supported, and WebSockets for ongoing bidirectional interaction. Define
  who creates the connection and who closes it.

- Load a snapshot and establish a cursor or revision so events between snapshot
  and subscription can be recovered. Ignore duplicates and older versions.
  Refetch when continuity is uncertain.

- For a complete, versioned event, update the matching cache entry immutably.
  For an incomplete notification, invalidate only the affected group. Coalesce
  bursts to avoid a refetch per message.

- Reconnect with bounded backoff and jitter. Refresh authorization and
  subscriptions on identity changes. Display a stale or disconnected state when
  the user may act on outdated data.

- Define offline behavior per action. Allow read-only access to approved cached
  data where policy permits. Queue a write only when persistence, replay order,
  expiration, idempotency and conflict handling have been designed.

- A background job needs a durable identifier and a terminal status. Stop
  polling on terminal states. Restore progress by querying the server after a
  reload where supported.

# 14. Errors and session boundaries

| Condition                 | User experience                              | Engineering behavior                                         |
| ------------------------- | -------------------------------------------- | ------------------------------------------------------------ |
| Initial read fails        | Recovery screen with retry                   | Keep the error scoped to the affected route or panel         |
| Background read fails     | Keep usable data and show stale status       | Record a sanitized diagnostic and allow retry                |
| Validation fails          | Inline field errors and summary              | Preserve draft, focus first actionable field                 |
| 401                       | Restore session or request login             | Deduplicate refresh, bound replay, prevent loops             |
| 403                       | Explain missing access                       | Stop denied operations and remove obsolete protected data    |
| 404                       | Resource unavailable with safe navigation    | Reconcile lists or route state as appropriate                |
| 409 or 412                | Show conflict and offer reload or merge      | Preserve local input and compare versions                    |
| 429                       | Rate-limit feedback                          | Honor server retry instructions and limit repeated requests  |
| Timeout or 5xx            | Explain uncertainty and offer safe recovery  | Distinguish a failed read from a potentially committed write |
| Cancelled request         | Neutral cancelled state where user initiated | Suppress generic failure reporting                           |
| Unexpected render failure | Scoped error boundary and reset action       | Report sanitized stack and correlation metadata              |

## Session changes

The starter serializes refresh, login and logout with `runSessionOperation`. A
Web Lock coordinates tabs on the same origin. Where unavailable, a promise queue
coordinates one tab. Keep the HTTP timeout bounded. The client cannot guarantee
server revocation when logout fails.

Refresh, token rotation in another tab and a protected 403 prompt a profile
check. Returning to a visible tab also rechecks the profile. Coalesce
simultaneous checks. Ignore late results from an old generation. A network
failure keeps the last profile with a retry action. A rejected profile request
(401/403) or mismatched user ID ends the session. An access or login change
clears cached data and re-evaluates route guards. Use the stable per-login
`sessionScope` for the customer service, since the profile object can change
without a new session.

Follow this sequence on logout or identity replacement.

1. Stop accepting operations for the outgoing identity. Detach subscriptions and
   abort owned work.

2. Cancel relevant reads. Clear or replace old private query caches, persisted
   data, drafts and stores according to policy.

3. Isolate delayed callbacks with a session generation or a replacement client.
   A tenant key alone does not distinguish two users of the same tenant.

4. Rebuild session and routing context. Resume only after the new permissions
   and scope are known.

## Security and privacy

- Enforce authorization and sensitive business invariants on the server. A
  frontend guard improves navigation and feedback.

- Treat values delivered in browser JavaScript as public, including build-time
  environment variables. Keep signing secrets and private credentials
  server-side.

- Prefer an approved session design. For cookie sessions use appropriate
  HttpOnly, Secure and SameSite settings with CSRF protections suited to the
  deployment. Starter currently stores its access token in localStorage and uses
  an HttpOnly refresh cookie. Same-origin scripts can read the access token.
  Keep this existing contract isolated in the HTTP layer and review any storage
  change separately. Verify allowed redirect targets.

- Render untrusted input as text. Sanitize rich content through an approved
  policy and restrict links and embedded content. Treat uploaded files as
  untrusted, with server-side validation and access control.

- Log safe codes, operation names, timings and correlation IDs. Exclude
  credentials, signed URLs, private request bodies and customer data from
  analytics, telemetry, fixtures and AI prompts. Apply equivalent controls to
  developer tools and persisted caches.

# 15. UI and accessibility

Use the established design system. Keep primitives concerned with interaction,
appearance and accessibility. A domain component can combine these primitives
with status labels, formatting and permitted actions. Use typed variants for
finite visual choices and composition for independently changing content.

- Use semantic links for navigation and buttons for actions. Give icon-only
  actions accessible names. Preserve visible focus, keyboard navigation and
  predictable tab order.

- Dialogs need a name, appropriate initial focus, contained keyboard interaction
  and restored focus on close. Confirm destructive intent with the affected
  resource and consequence.

- Associate labels, hints and validation messages with fields. Announce
  important asynchronous results without announcing every progress event. Pair
  colors with text or icons.

- Check narrow screens, zoom, long translations, dark theme, reduced motion and
  loading placeholders. Avoid hiding required actions behind hover-only
  interactions.

- Format complete translated messages with interpolation and plural rules. Test
  Russian, Kazakh and English where those locales are supported. Keep server
  codes stable and translate in the presentation layer.

- Distinguish calendar dates from timestamps. Preserve time zones and define
  inclusive/exclusive ranges. Use locale-aware display. Follow the API's agreed
  decimal or minor-unit representation for money and its currency-specific
  rounding rules.

# 16. Performance and React Compiler

Measure the interaction first. Record the slow route, data volume, device,
network and production-build baseline. Inspect requests, bundle chunks, React
commits and main-thread activity before selecting a fix.

| Symptom                          | Check first                                               | Likely fix                                                        |
| -------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------- |
| Slow route entry                 | Network waterfall and large initial chunk                 | Parallel loading, intent-based prefetch, split heavy views        |
| Search input lags                | Synchronous filtering and excessive renders               | Reduce render work, defer expensive display, debounce the request |
| Table rerenders repeatedly       | Unstable columns, data fallbacks and controlled state     | Stabilize relevant inputs and narrow subscriptions                |
| Large list scrolls poorly        | DOM count, item measurement and cell work                 | Virtualize after profiling and verify keyboard focus              |
| Form typing rerenders whole page | Broad subscriptions                                       | Subscribe to the fields and metadata needed by each view          |
| Too many requests                | Duplicate keys, broad invalidation and freshness settings | Unify options and scope cache policies                            |
| Memory grows after navigation    | Event listeners, URLs, timers and retained files          | Add cleanup and bound retained data                               |

When React Compiler is enabled, verify that the actual build is configured to
run it. Check compiled components in React DevTools where available and compare
profiler results. Do not rely on compiler optimizations for correctness. Keep
effect dependencies accurate. Use manual memoization when a measured cost or
third-party identity requirement justifies it. Review existing memoization
before removing it. A temporary compiler opt-out should identify the affected
behavior and regression test.

# 17. Testing by risk

| Level               | Test                                                              | Typical tools                            |
| ------------------- | ----------------------------------------------------------------- | ---------------------------------------- |
| Unit                | Filter normalization, policies, mapping, reducers and serializers | Vitest                                   |
| Component           | Keyboard use, loading, validation, focus and accessibility        | Testing Library and user-event           |
| Network integration | Generated SDK, errors, cancellation and cache transitions         | MSW with a fresh QueryClient             |
| Browser             | Navigation, uploads, forms, session transitions and permissions   | Playwright                               |
| Contract            | Stale generated artifacts, changes to schemas and operation IDs   | Regeneration, typecheck and OpenAPI diff |

Use synthetic fixtures with realistic cases. Mock at the HTTP boundary when
testing the SDK and query behavior. Create a fresh cache per test, control
retries and time where needed, and assert visible outcomes. A useful
invalidation test checks what stays untouched as well as what changes.

```ts
it('invalidates lists only within the active tenant', async () => {
  const client = new QueryClient();
  const filters = { page: 1, pageSize: 20, sort: 'title' } as const;
  const a = documentKeys.page('a', filters);
  const b = documentKeys.page('b', filters);
  const detail = documentKeys.detail('a', '42');
  client.setQueryData(a, []);
  client.setQueryData(b, []);
  client.setQueryData(detail, { id: '42' });

  await client.invalidateQueries({ queryKey: documentKeys.lists('a') });
  expect(client.getQueryState(a)?.isInvalidated).toBe(true);
  expect(client.getQueryState(b)?.isInvalidated).toBe(false);
  expect(client.getQueryState(detail)?.isInvalidated).toBe(false);
  client.clear();
});
```

Also test late responses after logout, concurrent edits, failed background
refresh after a successful write, cancellation followed by retry, expired upload
URLs, empty last pages and navigation while a form is dirty. Use a browser test
for actual focus, file selection and download behavior.

# 18. Tooling and delivery

## A practical baseline

Use the workspace package manager and lockfile consistently. For a pnpm
workspace, expose predictable scripts for generation, development, lint,
typecheck, tests and build. Use the root `pnpm check` for the checks defined
above. Keep applications independently buildable and deployable.

| Need                    | Starting point                                            | Add when justified                                                |
| ----------------------- | --------------------------------------------------------- | ----------------------------------------------------------------- |
| Fast feedback           | Vite, strict TypeScript, existing formatter and Oxlint    | Targeted ESLint rules if the pinned setup lacks required coverage |
| Query correctness       | Shared factories, cache tests and Devtools in development | TanStack Query lint plugin after checking compatibility           |
| Workspace orchestration | pnpm scripts and dependency graph                         | Turborepo tasks and caching for repeated costly builds            |
| Import boundaries       | Explicit package exports and review                       | Restricted imports or dependency-cruiser when drift appears       |
| Dependency hygiene      | Lockfile review and approved registry                     | Knip for unused exports, Renovate for reviewed upgrades           |
| Contract compatibility  | Reproducible codegen and consumer typecheck               | oasdiff or equivalent breaking-change reporting                   |
| Local feedback          | One documented verification command                       | Lightweight Git hooks for quick checks, with CI authoritative     |

## CI and release flow

1. Install from the lockfile with the approved toolchain. Validate the API spec
   and generate the client and routes before dependent typechecks.

2. Check formatting, lint, dependency direction and TypeScript. Run available
   unit and integration suites where configured, build production artifacts and
   verify critical browser flows.

3. Include schema content, generator configuration, tool versions and relevant
   public build settings in cache inputs. Keep credentials and private data out
   of caches and public source maps.

4. For independently deployed services, deploy backward-compatible backend
   additions first. Roll out the frontend consumer, monitor errors and remove
   the old contract only after old clients can retire.

5. Keep a rollback path. Check stale browser bundles, cached HTML and long-lived
   tabs against the new API. Distinguish route failures, HTTP failures and
   client exceptions in monitoring.

## Guidance for coding agents

Document the actual commands, generated paths, dependency direction and one
working reference feature in the repository's agent instructions. Ask agents to
inspect the closest existing implementation, preserve public behavior, limit
edits to the task and report checks actually run. Keep private data inside
approved environments. Avoid copying an entire handbook into every prompt.

# 19. Worked decisions

## A read-only details screen

Start with the generated read operation, a typed query option and a screen.
Reuse the same option in a loader if navigation preloading matters. Export a
named prefix from the query file when a related mutation needs it. A service,
mapper and local store add little while the response is already renderable.
Verify direct navigation, loading, missing records and access denial.

## A CRUD screen with a searchable table

Validate URL inputs and normalize filters once. Derive the list key from those
filters. Use a form draft for edits and track the version. Update the detail
from an authoritative response, refresh affected lists, and close the dialog
after success. On conflict preserve the draft. Extract separate columns, schemas
and actions only as their behavior grows. Verify filter changes, last-page
deletion and stale responses.

## A file upload that grows into a workflow

Begin with a mutation and per-attempt cancellation. Add a transport adapter for
progress. Add a service when initialization, transfer and confirmation become
separate calls. Add a manager when concurrent transfers must survive page
changes. Track processing separately and refresh file lists only when the item
should appear. Test cancellation at each stage and reconcile incomplete
transfers.

## A dashboard with shared filters

Let the URL own the reporting period. Each panel gets its own query definition
with the relevant dependencies. Fetch independent panels concurrently. Keep one
panel failure from blanking the others. Share a pure date conversion only when
panels have the same timezone and range semantics. Consider a combined endpoint
if consistency requires one server snapshot.

## Migrating handwritten calls to Hey API

Select one operation. Capture its current URL, headers, serialization, response
and error behavior in integration tests. Generate an equivalent SDK function and
swap only the transport behind the existing query options. Preserve cache
identity when response semantics are unchanged. Update or version keys if the
data shape changes. Remove redundant adapters after consumers and failure paths
are covered.

# 20. Review checklist

- [ ] The smallest owner holds each decision. Every new file has a specific
      responsibility.

- [ ] Generated contracts are reused. Runtime boundaries and partial updates are
      explicit.

- [ ] Cache keys cover all response inputs and identity scopes. Related lists
      and detail queries share deliberate prefixes.

- [ ] Writes handle concurrent attempts, cancellation, partial success and
      uncertain outcomes where relevant.

- [ ] The URL, cache, form and local state each own distinct facts.

- [ ] Loaders and screens use the same query definitions. Hidden or inaccessible
      resources remain protected by the server.

- [ ] Initial load, refresh, empty state, failure and retry are understandable
      and accessible.

- [ ] Keyboard navigation, focus, responsive layout and supported locales work
      for the changed flow.

- [ ] Private data stays out of logs, snapshots, URLs and unauthorized storage.

- [ ] Record checks of changed behavior and credible failure paths, including
      coverage gaps. Code generation, typecheck, lint and build are
      reproducible.

- [ ] New dependencies and abstractions solve a concrete problem. Release and
      rollback remain compatible with deployed clients.

# Technical references

The file choices and thresholds in this handbook are engineering
recommendations. The following references describe the underlying APIs. Examples
assume project-specific type names and adapters and should be checked against
the installed packages.

- [React effects](https://react.dev/learn/you-might-not-need-an-effect) and
  [React Compiler](https://react.dev/learn/react-compiler/introduction)

- [TypeScript strictness](https://www.typescriptlang.org/tsconfig/strict.html)

- [Hey API SDK generation](https://heyapi.dev/docs/openapi/typescript/plugins/sdk)
  and [Axios transport](https://github.com/axios/axios)

- [Query keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys),
  [typed options](https://tanstack.com/query/latest/docs/framework/react/typescript),
  [cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation)
  and
  [invalidation](https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation)

- [Mutation callbacks](https://tanstack.com/query/latest/docs/framework/react/reference/functions/useMutation)
  and
  [mutation context](https://tanstack.com/query/latest/docs/framework/react/reference/type-aliases/MutationFunctionContext)

- [Router data loading](https://tanstack.com/router/latest/docs/guide/data-loading),
  [React Hook Form](https://react-hook-form.com/docs/useform),
  [Zod resolver](https://github.com/react-hook-form/resolvers#zod),
  [Zod](https://zod.dev/api) and
  [Table pagination](https://tanstack.com/table/latest/docs/framework/react/guide/pagination)

- [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
  and [WAI accessibility patterns](https://www.w3.org/WAI/ARIA/apg/patterns/)
