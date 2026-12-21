# Architecture

Load when deciding where code goes, reviewing a boundary, or explaining why
the demo and the product are one app.

> Library names below (zod, MSW, TanStack Query, Playwright, ESLint) are the
> reference implementation's. Map each to the repo's own choice with
> `stack.md`; the rules hold for any library that fills the role.

## Layers

Dependencies point down only. A layer never imports a layer above it.

| # | Layer | Holds | May import |
|---|---|---|---|
| 1 | Design system | Tokens, primitives, state patterns: skeleton, empty, error, not found, forbidden | nothing from the app |
| 2 | Contract | Runtime schemas per endpoint (request, response, field errors), inferred types, error kinds, permissions, the typed client | the schema library only |
| 3 | Features | Screens, their query options, mutations and invalidation | 1, 2, and the app's ports |
| 4 | App | Router, layout, transport config (base URL, credentials, QueryClient retry defaults), auth state from `GET /api/me`, the effects port | 1, 2, 3 |
| 5 | Mock layer (demo entry only) | Network mock handlers, in-memory db, seeds, scenarios, clock, toolbar, "demo data" marker, labs routes | 1, 2, 4, labs |
| 6 | Backend | The real server | the contract, as its spec |

The backend is not needed to build, review or sign off a screen.

**App ports** are the only part of the app a feature may import: the
configured API client, the effects port and the current user
(`templates/src/app/ports.ts`). Everything else in `app/` is off limits to
features, which keeps the module graph acyclic: the router imports features,
features import ports, ports import nothing that imports features.

## How the demo is loaded

One entry file. Before rendering:

```ts
if (import.meta.env.VITE_DEMO === "true") {
  const { startDemo } = await import("./mocks/demo");
  const demo = await startDemo(transport);   // starts MSW, mounts the toolbar
  effects = demo.effects;                    // toast-only effects
  extraRoutes = demo.labsRoutes;             // labs, demo only
}
```

The bundler replaces the flag with a constant, so in a product build the
branch and the dynamic import are dropped. Verify it once per project: build
the product and search the output for a string only the mock layer has (the
templates' toolbar label "Demo data"). The templates were checked this way.

## The effects port

The one injected seam. It covers client-side effects that never reach
`/api`:

- full-page redirects: OAuth, third-party app installs, checkout
- `window.open`
- clipboard
- `mailto:` links
- downloads from a URL the server gave you

The product implements them for real. The demo implements them as a toast
that says what would happen ("Demo: would leave the app for ... (checkout)").

Keep it small: five methods in the template. Before adding a method, ask
whether the effect is an HTTP call to our own API. If it is, it goes through
the contract and MSW, not the port. "Create a checkout session" is an API
call (mock it); "send the browser to the checkout URL it returned" is an
effect (port).

## Boundaries, enforced by lint

`templates/eslint.config.mjs` encodes every rule below with ESLint's built-in
`no-restricted-imports`, `no-restricted-globals` and `no-restricted-syntax`,
so no plugin is needed.

| Rule | Why |
|---|---|
| Features import only the design system, the contract and `app/ports` | Screens stay identical in demo and product |
| Features never read `import.meta.env` or `process.env` | Config lives in the app layer |
| Features never call `fetch`, `XMLHttpRequest`, `window.open`, `location` or the clipboard | API calls go through the typed client; effects through the port |
| No identifier named `demo`/`isDemo` in features | No demo branches |
| Nothing outside `labs/` imports a `*.sketch` file | Sketch mocks can't leak into features |
| Only the mock layer imports `labs/` | Labs register from the demo entry only |
| No file under `src/routes/` is named `labs*` or sits in a `labs/` folder | File-based routing can't pick up labs |
| The app, routes and features never import `mocks/` or `msw` statically | The product bundle never contains the mock layer |
| The contract imports zod only; the design system imports nothing from the app | Lower layers stay reusable |
| Raw hex colours are banned outside the design system | Tokens only |

`no-restricted-imports` does not see dynamic `import()`. The entry file
relies on that; features get an extra `no-restricted-syntax` rule on
`ImportExpression` so they can't load the mock layer lazily either.

The templates' rules were tested by planting one violation of each kind:
lint reported all 16.

## Anti-patterns

- **A second app for the demo.** Every screen is written twice and drifts.
  See "Why one app" below.
- **`if (demo)` in a screen**, or a prop like `isDemo`. The screen is no
  longer the product's screen.
- **Mutations that only toast in the demo.** The demo can't show the list
  after an add or delete, so the most important states are never designed.
  Mock mutations write to the in-memory db.
- **Query keys or the error class copied between places.** Keys live next to
  their query options in the feature; the error class lives in the contract.
- **Bespoke mock logic**: client-side joins, magic sorts, invented fields in
  a server-honest handler. The demo then shows something the server can't do
  cheaply. Keep that in labs until promoted.
- **The effects port growing into an API layer.** If a method takes a
  request body, it is probably an API call.
- **Mock data with short, tidy text.** Real data has 40-character SHAs, deep
  paths and long names. Short mock text hides layout bugs until production.

## Why one app (option C) beat the alternatives

Three shapes were weighed:

- **A. Separate demo app and product app.** Fast to start; the demo team
  moves freely. Every screen is written twice. Drift is caught by heuristics
  (comparing labels) and still happens: a list screen shipped without the
  demo's paging, filters and "add" button. Query keys and the error class
  were hand-copied.
- **B. Shared screens with injected adapters.** Screens live in a package;
  each app injects a data adapter. No duplicate screens, but the adapter
  surface grows with every endpoint, the demo adapter becomes a second
  implementation of the API, and real network states (latency, failures,
  retries, caching) never run in the demo.
- **C. One app, mocked at the network** (this skill). The query layer,
  caching, retries and error handling all run in the demo exactly as in
  production. The only injected seam is B's adapter shrunk to effects that
  can't be mocked at the network.

C costs more up front (MSW, a contract, scenarios). It removes the drift
class entirely: there is nothing to drift from.

## Costs and mitigations

| Cost | Mitigation |
|---|---|
| A contract before any backend exists | It is a draft until the gate; editing it is part of iterating |
| Handlers to write per endpoint | The shared query helper and the `handle()` wrapper make most handlers a few lines |
| Seeds can rot when schemas change | Seeds are validated against the schemas at load and fail loudly |
| Mock behaviour can drift from the server | Server-honest rule, `backend` notes, and the same flows run against the real backend at step 8 |
| The full check suite takes minutes | The fast check takes seconds and runs after each change; the full suite runs at the gate and in CI |
| MSW needs a service worker file | Served by MSW's Vite plugin only in demo mode, so the product build has no worker file |

## Future work (out of scope for now)

Websockets and realtime, i18n, performance budgets for very large lists, and
review comments on the preview deploy.

## Origin

Generalised from the SnapBerry platform, a React and TanStack Start app
that kept a separate demo app next to the real one. What worked there carried
over: one design system package with a lint ban on raw colours, screens
reading through the real query layer, a URL state switch with a demo
toolbar, long real-world mock text, layout and click checks over every
route, and spec-linked flows run against a seeded backend. What hurt there
(screens written twice, copied query keys and error class, toast-only
mutations) is what the single-app shape fixes.
