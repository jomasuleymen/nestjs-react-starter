# Starter Web

React 19, TypeScript 6, Vite 8, TanStack Router and Query, Zustand, Zod,
usehooks-ts, shadcn/ui and Tailwind CSS 4. The app includes sign-in, a protected
Workspace with reusable examples, theme selection, sign-out, 403 and 404 pages.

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

## Where to make changes

- `src/app` connects the router, query client, session callbacks and layout.
- `src/routes` owns URL search validation, redirects and access checks. Put
  authenticated pages under `_protected`. The index redirects to `/workspace`. A
  safe internal return URL takes precedence after sign-in.
- Register a protected route and a matching entry in
  `src/modules/workspace/templates.ts`. Workspace cards and the sidebar on
  `/sidebar` share that list. Use the same access rule for the route. The API
  remains responsible for authorization. Show working interfaces only. Reuse the
  implementation directly from the repository.
- Import `FileUploadList` from `@modules/files` to reuse the uploader on
  `/files`. It uploads real files and only tracks the current visit.
- `src/modules/auth` contains the login form and session state. Expose
  cross-module imports through the module's public entry point.
- `src/api/http` owns the two SDK clients. Use `apiClient` for authenticated
  operations. Login, logout and refresh use `sessionClient` without automatic
  retries. The current access token stays in localStorage and is accessible to
  same-origin JavaScript. Only the server sets the HttpOnly refresh cookie.
- `src/shared/theme/useColorScheme.ts` syncs the theme across tabs with
  `useLocalStorage`. Keep the stored preference compatible with existing users.
- `src/shared/ui` contains local shadcn/ui primitives. Review registry changes
  against the local Button and Input before replacing either file. Use
  `components.json` for aliases, `src/styles.css` for theme variables and
  `src/shared/components/Brand.tsx` for the wordmark.

## Generated code and checks

```sh
pnpm generate
pnpm lint --filter=@starter/web
pnpm typecheck --filter=@starter/web
pnpm build --filter=@starter/web
```

Run `pnpm api:generate` after changing the backend contract during a dev
session, then `pnpm typecheck`. Import operations and types from
`@starter/api-client`. The [root guide](../../README.md#shared-api-client)
explains generation and caching.
