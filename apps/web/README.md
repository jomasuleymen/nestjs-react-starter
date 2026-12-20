# Starter Web

React 19, TypeScript 6, Vite 8, TanStack Router, Query and Table, Zustand, React
Hook Form, Zod 4, usehooks-ts, shadcn/ui (Base UI), Sonner and Tailwind CSS 4.
The app includes sign-in, a protected Workspace with reusable examples, theme
selection, sign-out, 403 and 404 pages.

Use the
[Frontend engineering handbook](../../docs/frontend-engineering-handbook.md) for
implementation and review. Import Zod from `zod` across the frontend.

## Local development

Run from the monorepo root with Node.js 24 and the pinned pnpm version.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev --filter=@starter/web
```

Open `http://localhost:5173`. Turbo prepares the SDK and route tree without a
running API. Vite proxies `/api` to `http://localhost:3000`. To change origins,
copy `.env.example` to `.env.local` inside this directory. Set `VITE_API_URL` to
the API origin without `/api`, or leave it empty for the local proxy.
`VITE_API_PROXY_TARGET` configures Vite only. All `VITE_*` values are public.

To sign in, follow the [API setup](../api/README.md) and use an existing account
or the optional admin seed. Run `pnpm dev` to start both applications. Without a
stored access token the app opens the login form without calling the API, even
if a refresh cookie exists. With a token it checks `/api/auth/me`. Only a 401 on
a protected request sent with the current token triggers refresh and at most one
retry. A delayed 401 can reuse the refreshed token for the same session. Signing
out clears the session in other tabs. A different login reloads other tabs to
discard data from the previous account, including unsaved forms.

## Session and response boundaries

Login, refresh and logout share a same-origin Web Lock when available. The
fallback serializes requests within a single tab. Logout clears the UI first. A
later login waits for the outgoing request to settle. A failed logout still
requires server-side expiry or revocation.

The app rechecks `/api/auth/me` after refresh, a protected 403 and when
returning to a visible tab. A change in effective access, roles or login
invalidates routing and cached private data. Session scope survives a profile
update. Logout and a new login create a new scope. The API enforces access on
every protected request.

Use `parseResponse` with Zod schemas at critical response boundaries. Check
schema outputs against DTOs from `@starter/api-client`. Keep errors free of raw
Axios config and bodies. Use `ApiError.toJSON()` for diagnostic fields.

## Where to make changes

- `src/app/App.tsx` mounts the router, applies the theme and provides the query
  client and application error boundary. Keep session callbacks and cleanup in
  `bootstrap.ts`. Read Vite settings in `shared/config/env.ts` so the HTTP layer
  can use them without importing `app`.
- `src/routes` owns URL search validation, redirects and access checks. Put
  authenticated pages under `_protected`. The index opens Workspace when allowed
  and personal permissions otherwise. A safe internal return URL takes
  precedence after sign-in.
- Use `@modules/<domain>` for shared exports. Only routes can import individual
  screens via `@modules/<domain>/pages/<Name>Page`. Pass data to pages as props.
  The protected layout lives in `src/routes/_protected/-ApplicationLayout.tsx`.
- Register a protected route and a matching entry in
  `src/routes/_protected/-templates.ts`. Workspace links and the application
  sidebar share that list. Workspace reuses the default list query when both
  customer view and statistics are granted. Status links match the statistics
  scope. Expanding recent customers shows up to four records from the visible
  list. The account link opens the profile at `/sidebar` or personal access and
  sessions at `/permissions` when Workspace is unavailable. Define the rule once
  in `src/routes/_protected/-access.ts` and use `guardPage('/path')` in the
  route. The API remains responsible for authorization. Show working interfaces
  only. Reuse the implementation directly from the repository.
- Import `FileUploadList` from `@modules/files` to embed the lazy uploader in
  another route. Render it inside Suspense with the current `access` snapshot.
  The Files page imports it directly inside its split route. Each list runs up
  to three uploads concurrently. The upload service in `api/upload.service.ts`
  coordinates the signed PUT and confirmation. Leaving the page cancels pending
  work. A lost confirmation response can mean the server already committed the
  file. Use **Повторить подтверждение** to confirm the same ID without another
  PUT. Recovery lasts for the current visit. The transfer aborts after one
  minute without progress. Cancelling a download stops preparation of the signed
  link until the browser takes over. Completed files appear in a separate
  paginated list for their owner. For custom controls inside the Files module,
  use `useMutation(fileMutations.upload(access))` with a file and an optional
  abort signal.
- `src/modules/auth` contains the login form and session state.
- `src/shared/api/http` (alias `@api/http`) owns the two SDK clients. Use
  `apiClient` for authenticated operations. Login, logout and refresh use
  `sessionClient` without automatic retries. The current access token stays in
  localStorage and is accessible to same-origin JavaScript. Only the server sets
  the HttpOnly refresh cookie.
- `src/shared/theme/useColorScheme.ts` syncs the theme across tabs with
  `useLocalStorage`. Keep the stored preference compatible with existing users.
- `src/shared/ui` contains local shadcn/ui primitives. Review registry changes
  against the local Button and Input before replacing either file. Use
  `components.json` for aliases, `src/app/styles/globals.css` for global styles,
  `src/app/styles/theme.css` for theme variables and
  `src/shared/components/Brand.tsx` for the wordmark.

## Adding a module

Start with a page in `src/modules/<domain>/pages`. Add an explicit `index.ts`
for non-page exports when a caller needs one. Add directories when a use case
needs them. Use relative imports inside the module. Keep other modules out of
its dependencies. Oxlint checks relative imports against the containing
`src/modules/<domain>` directory automatically. Use aliases for shared code.

| Directory            | Responsibility                                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `pages/`             | Compose a screen from features and components.                                                                           |
| `features/<action>/` | Implement one interaction, such as `auth/features/login` or `files/features/upload`. Keep form-specific validation here. |
| `components/`        | Reuse domain UI across actions or pages.                                                                                 |
| `model/`             | Define domain rules, permissions, types and shared schemas.                                                              |
| `api/`               | Adapt SDK calls and colocate query options, mutation options and cache keys. Reuse generated DTOs.                       |
| `hooks/`, `lib/`     | Share hooks and pure helpers within the domain.                                                                          |

## File and folder names

Use the domain directory name as the prefix for a domain-wide role. For example,
`modules/customers/api/customers.mutations.ts` belongs to `customers`, even when
an operation affects one customer. Name a local schema after the action and a
shared helper after its subject. Add files as needed.

| Responsibility                      | Examples                                                                |
| ----------------------------------- | ----------------------------------------------------------------------- |
| API adapter                         | `customers.api.ts`                                                      |
| Query and mutation keys and options | `customers.queries.ts`, `files.mutations.ts`                            |
| Schemas, types, constants           | `customers.schema.ts`, `customers.types.ts`, `files.constants.ts`       |
| Store, access and domain rules      | `auth.store.ts`, `auth.permissions.ts`, `files.policy.ts`               |
| UI and page components              | `CustomerTable.tsx`, `CustomerDetailsPage.tsx`                          |
| Table column configuration with JSX | `customers.columns.tsx`                                                 |
| Hook and utility                    | `useApiFormErrors.ts`, `date.utils.ts`                                  |
| Feature folders and local schemas   | `features/save-customer/`, `features/login/login.schema.ts`             |
| Infrastructure                      | `query.client.ts`, `http.client.ts`, `api.error.ts`, `token.storage.ts` |

Keep component files in PascalCase and hooks in camelCase starting with `use`.
Use kebab-case for multiword folders. Keep conventional entry points such as
`index.ts`, `router.ts`, `bootstrap.ts` and `env.ts`. Preserve route filenames,
generated names and registry names under `shared/ui`. The `utils` alias in
`components.json` points to `@shared/lib/css.utils` for `cn`.

## Import boundaries

Keep the domain entry point small. Export route schemas and operations that
other layers consume. Keep pages out of the barrel so the router plugin can
split each page independently. Import siblings directly within the module.

| Importer                  | Local dependencies                                            |
| ------------------------- | ------------------------------------------------------------- |
| `app` and the entry point | `routes`, generated route tree, public modules, `shared`      |
| `routes`                  | Other routes, public modules, individual pages, `shared`      |
| `modules/<domain>`        | Files in the same domain, `shared`, public workspace packages |
| `shared`                  | Other shared files and public workspace packages              |

[Oxlint](./oxlint/module-boundaries.plugin.mjs) checks imports and re-exports,
including literal dynamic imports and import types. Compose cross-domain screens
in a route. For example, the customer route applies the auth rule, creates a
session-scoped service and passes it to the screen. The customer module has no
dependency on the auth store.

## Customers as a reference module

Open **Клиенты** with a manager grant. PostgreSQL stores the records. The server
applies ownership, filters, sorting, counts and paging. The creation date range
uses a shadcn calendar with inclusive local days. Keep personal data out of
shareable search URLs.

```text
src/
├── routes/_protected/customers/
│   ├── route.tsx                 # access, search validation and service scope
│   ├── index.tsx                 # list loader and navigation
│   └── $customerId.tsx           # detail loader and return path
└── modules/customers/
    ├── api/
    │   ├── customers.api.ts        # session-scoped SDK adapter
    │   ├── customers.queries.ts    # keys and options shared with loaders
    │   ├── customers.mutations.ts  # mutation keys, writes and cache updates
    ├── model/
    │   ├── customers.constants.ts   # permitted values and search defaults
    │   ├── customers.schema.ts      # URL validation
    │   ├── customer-input.schema.ts # lazy editor validation
    │   └── customers.types.ts       # inferred types and list response
    ├── components/                 # table, columns, filters and badges
    ├── features/
    │   ├── save-customer/          # create and edit share a form and dialog
    │   ├── change-status/          # selection on the current page only
    │   └── remove-customer/        # confirmation and deletion
    ├── pages/                      # CustomersPage and CustomerDetailsPage
    ├── lib/date.utils.ts
    └── index.ts                    # exports for route loaders and guards
```

- Customer and employee directories share `DirectorySearch` and
  `DirectoryFilters`. Search commits on Enter or after 300 ms. Reset also clears
  the pending draft and focuses search. Narrow layouts show the number of active
  secondary filters on the disclosure button.
- Use `paginationFields` from [pagination.ts](src/shared/lib/pagination.ts) for
  directory URL validation. Users and Customers start at 10 rows. Files and
  Audit start at 20. Use `PageSizeSelect` to change the size, reset to the first
  page and keep filters. `usePageBounds` corrects stale page links after the
  current query succeeds.
- Keep list selectors in the validated URL and query key. The API filters, sorts
  and paginates before returning rows. TanStack Table handles rendering and
  selection by ID. A change of selectors clears selection and preserves keyboard
  focus on mounted controls. Detail links preserve search parameters for the
  return trip.
- Keep form values and dirty state in React Hook Form. Use the Zod resolver for
  local checks. Read field lengths and initial status options from the SDK's
  `CreateCustomerDtoSchema`, `UpdateCustomerDtoSchema` and
  `UserProfileDtoSchema`. Match server field names against the known form
  fields. Unknown errors belong at form level. The login form also uses React
  Hook Form with `zodResolver` and shares `shared/forms/FormField.tsx` with the
  customer form.
- Update the detail cache after a successful write and invalidate all list
  variants in the same scope. Remove the deleted detail from the cache. A new
  login gets a new scope even for the same account.
- Access changes rebuild the per-session service. The SDK forwards abort
  signals. The UI handles a create-only acknowledgement without caching customer
  details. The API requires separate actions for editing, assignment, archive
  and deletion.

## Query and mutation keys

Define keys beside the options that use them. See
[Customer reads](src/modules/customers/api/customers.queries.ts),
[Customer writes](src/modules/customers/api/customers.mutations.ts) and
[File actions](src/modules/files/api/files.mutations.ts). Group operations by
domain and pass dependencies explicitly. Files needs no session service.

| Caller       | Example                                                                     |
| ------------ | --------------------------------------------------------------------------- |
| Route loader | `void queryClient.query(customerQueries.list(service, search)).catch(noop)` |
| Screen       | `useQuery(customerQueries.list(service, search))`                           |
| Detail cache | `queryClient.getQueryData(customerQueries.detail(service, id).queryKey)`    |
| Editor       | `useMutation(customerMutations.save(service, id))`                          |
| Upload       | `useMutation(fileMutations.upload(access))`                                 |

- Add a domain without editing [QueryClient](src/app/query.client.ts). Use the
  options' `.queryKey` for typed cache reads and writes. Use a fresh scope per
  session and tenant. Keep secrets out of keys.
- Set `meta: { invalidates: [customerKeys.lists(service.scope)] }` on a write.
  The domain updates or removes affected details in `onSuccess`. After success,
  the client cancels older list requests and awaits the scoped refresh. Keep
  notifications, navigation and dialog dismissal at the call site.
- Use `useApiFormErrors(save.error, setError, ['name', 'email'])` in forms
  backed by React Hook Form. List editable field paths in focus order.

## Initial JavaScript

Keep route validation and query options lightweight. Import tab content in the
split page that renders it. Use `IconButton` with a required `label` for an
icon-only action. It supplies the accessible name and tooltip.

The Vite warning threshold is 750 kB per minified chunk. The shared entry is
about 704 kB (191 kB Brotli). To compare builds, run `pnpm generate` followed by
`pnpm --filter @starter/web exec vite build --manifest`. Follow static imports
from the HTML entry and the active route in `dist/.vite/manifest.json`. Count
each JS file once and compare its size and compressed size.

## Generated code and checks

```sh
pnpm generate
pnpm lint --filter=@starter/web
pnpm typecheck --filter=@starter/web
pnpm build --filter=@starter/web
pnpm check --force
```

Run `pnpm api:generate` after changing the backend contract during a dev
session, then `pnpm typecheck`. Import operations and types from
`@starter/api-client`. The [root guide](../../README.md#shared-api-client)
explains generation and caching.
