# Stack recipe: React

Load when the repo is a React app (or `stack.md` picked the reference
stack), or when a template API looks wrong for the installed version. This
is one worked implementation of the roles in `stack.md`, not a requirement.

## Versions

Checked on 2026-12-21 against the npm registry. Each is the newest stable
release that was at least two weeks old on that date. The templates
type-check, lint, build and pass their own full check suite with exactly
these versions (`templates/package.json` pins them).

| Package | Version | Released | Notes |
|---|---|---|---|
| react, react-dom | 19.3.1 | 2026-10-14 | |
| @tanstack/react-query | 5.108.5 | 2026-12-05 | `isPending` is the loading flag (v5) |
| @tanstack/react-router | 1.171.0 | 2026-12-05 | code-based routes in the templates |
| zod | 4.6.7 | 2026-10-12 | `z.iso.datetime()`, `z.flattenError`, `z.prettifyError` are v4 APIs |
| msw | 3.0.9 | 2026-12-05 | v3; same `http` / `HttpResponse` style as v2 |
| @playwright/test, playwright-core | 1.65.2 | 2026-12-01 | pin `playwright-core` too, see below |
| @axe-core/playwright | 4.14.1 | 2026-11-24 | |
| vite | 8.4.1 | 2026-12-02 | |
| @vitejs/plugin-react | 6.3.1 | 2026-12-02 | |
| typescript | 6.0.3 | 2026-04-16 | not 7.x, see below |
| eslint | 10.16.0 | 2026-11-27 | flat config, `defineConfig` from `eslint/config` |
| typescript-eslint | 8.75.0 | 2026-12-07 | parser only; supports TypeScript below 6.1 |

In-memory db: a plain typed store, not a library. `@mswjs/data` was
considered; its last stable release (0.16.2) is from 2024, and a plain store
typed from the contract needs no API at all.

### Version traps found while checking

- **TypeScript 7** (7.0.2, July 2026) is out, but typescript-eslint 8.75
  declares `typescript <6.1` as its peer, so npm refuses the install. Use
  6.0.x until typescript-eslint supports 7.
- **MSW 3** renamed `onUnhandledRequest` to `onUnhandledFrame` in
  `worker.start()`. `http`, `HttpResponse`, `delay` and `setupWorker` are
  unchanged. MSW 3 ships a Vite plugin (`msw/vite`) that serves the worker
  script, so no `public/mockServiceWorker.js` is needed.
- **@axe-core/playwright** has `playwright-core` as a loose peer
  (`>= 1.0.0`). Without a pin npm installs the newest `playwright-core`,
  which differs from the one `@playwright/test` uses, and `new AxeBuilder({
  page })` stops type-checking. Pin `playwright-core` to the
  `@playwright/test` version.

## Recipe

### 1. Install

```bash
npm i react react-dom @tanstack/react-query @tanstack/react-router zod
npm i -D vite @vitejs/plugin-react typescript @types/react @types/react-dom @types/node \
  msw eslint typescript-eslint @playwright/test playwright-core @axe-core/playwright
```

Use the exact versions above, or newer ones after re-running the templates'
checks.

### 2. Layout

```
src/
  design-system/      (or a package)    layer 1
  contract/                              layer 2
  features/<feature>/                    layer 3
  features/shared/
  app/                                   layer 4: transport, effects, ports, router, App
  mocks/                                 layer 5: demo entry only
  labs/<idea>/                           sketches, demo only
  main.tsx                               the one entry
checks/
eslint.config.mjs
vite.config.ts
```

Copy from `templates/` in that shape; `templates/README.md` maps each file.

### 3. Vite

```ts
const demo = process.env.VITE_DEMO === "true";
export default defineConfig({
  plugins: [react(), ...(demo ? [msw({ mode: "worker-only" })] : [])],
});
```

Scripts: `"demo": "VITE_DEMO=true vite"`, `"build": "vite build"`,
`"build:demo": "VITE_DEMO=true vite build --outDir dist-demo"` (for a preview
deploy of the demo).

Declare the flags in `src/vite-env.d.ts` so `import.meta.env.VITE_DEMO` is
typed.

### 4. TanStack Query

- One `QueryClient` from `createQueryClient()` (`app/transport.ts`): no retry
  for `unauthenticated`, `forbidden`, `not-found`, `invalid`; at most two
  retries otherwise; mutations never retry.
- Register the error type once:
  `declare module "@tanstack/react-query" { interface Register { defaultError: ApiError } }`.
- Query options and keys live in `features/<feature>/queries.ts`, built with
  `queryOptions` / `infiniteQueryOptions`. Screens use those, never inline
  keys.
- Invalidate by key prefix after mutations (`itemKeys.lists()`).

### 5. TanStack Router

- Templates use code-based routes (`app/router.tsx`) so they type-check
  standalone. Labs are added by passing extra routes to
  `createAppRouter(queryClient, extraRoutes)`; only the demo entry does.
- Features read route state with `getRouteApi("/items")`, which is typed
  through the router `Register` without importing the app.
- **File-based routing**: keep `routesDirectory` at `src/routes` and labs in
  `src/labs`. The lint rule fails any file under `src/routes` named `labs*`
  or inside a `labs/` folder, so the generator can never pick one up. Register
  labs routes from the demo entry with `createRoute({ getParentRoute: () =>
  rootRoute, path: "/labs/..." })`. For route discovery in the checks, read
  the paths from the generated route tree.
- **TanStack Start**: the same split works; start MSW in the client entry
  only, behind the same flag, and use MSW's `setupServer` from `msw/node`
  in the server entry if server functions call `/api` during SSR.

### 6. MSW

```ts
import { http, HttpResponse, delay } from "msw";
import { setupWorker } from "msw/browser";

const worker = setupWorker(...handlers);
await worker.start({ onUnhandledFrame: "bypass", quiet: true });
```

Handlers are built from contract entries by `handle()` (`mocks/respond.ts`);
never type a URL in a handler.

### 7. Playwright and axe

`checks/playwright.config.mjs`: a `desktop` project (all checks) and a
`mobile` project (layout only), `webServer` starting `npm run demo` in mock
mode. Install browsers with `npx playwright install chromium`, or set
`CHROMIUM_PATH` to use one that is already on the machine. Run with
`--trace off` unless debugging a failure.

## Gotchas

- **Per-call mutation callbacks on unmounted components never run.** An
  optimistic delete removes the row, the row unmounts, and
  `mutate(id, { onError })` silently drops its rollback toast. Put rollback
  feedback in the hook's own `onError` (`useRemoveItem` in the templates).
  The flow for AC-4 caught this.
- **Grid and flex children default to `min-width: auto`.** Long SHAs and
  paths then push the page sideways on mobile. Use `minmax(0, 1fr)` tracks
  or `min-width: 0`. The mobile layout check caught this in the templates'
  own stand-in CSS.
- **`no-restricted-imports` ignores dynamic `import()`.** The entry file
  depends on that; features need the extra `ImportExpression` rule.
- **ESLint replaces rule options** when two config objects match a file;
  it does not merge pattern lists. Each layer's block lists all its
  restrictions.
- **StrictMode double-runs effects in development.** Mock handlers must be
  idempotent for reads; writes happen once per request, so they are fine.
- **Hot updates of handler files** need a page reload for the worker to see
  the new handlers. Scenario and db state survive the reload.
