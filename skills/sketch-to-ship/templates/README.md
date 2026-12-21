---
title: "sketch-to-ship templates"
status: draft
confidence: medium
last_tested: 2026-12-21
scope: personal
tooling: ["react", "typescript", "msw", "zod", "tanstack-query", "tanstack-router", "playwright", "eslint"]
tags: [skill, sketch-to-ship, templates]
owner: "@emb715"
---

# Templates

Copyable starting files for sketch-to-ship, using an "items" resource as the
example. They type-check, lint and build as written with the versions pinned
in `package.json`, and pass their own full check suite.

Copy the shape, rename "items" to your resource, delete what you don't need.

| File | Layer | What it is |
|---|---|---|
| `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html` | setup | pinned versions, scripts (`demo`, `check:fast`, `check:full`, `check:real`, `baselines`), MSW Vite plugin in demo mode only |
| `eslint.config.mjs` | boundaries | lint import rules for every layer, raw hex ban, labs out of file routing |
| `src/design-system/` | 1 | stand-in for your design system package: components, state panels, toasts, token CSS |
| `src/contract/http.ts` | 2 | `endpoint()`, error kinds, `ApiError`, `ContractError`, typed `request()` and `createClient()` |
| `src/contract/permissions.ts` | 2 | roles and the permission table |
| `src/contract/items.ts`, `me.ts` | 2 | example schemas and endpoints with `backend` notes |
| `src/contract/index.ts` | 2 | registry and the draft/frozen status line |
| `src/features/items/queries.ts` | 3 | query keys, query options, mutations, optimistic delete with rollback |
| `src/features/items/ItemsListScreen.tsx`, `ItemDetailScreen.tsx` | 3 | screens with skeleton, empty, error, forbidden, field-error and paging states |
| `src/features/items/DECISIONS.md` | 3 | decision log template |
| `src/features/shared/errors.ts` | 3 | error kind to state panel |
| `src/app/transport.ts` | 4 | base URL, credentials, QueryClient retry defaults |
| `src/app/effects.tsx` | 4 | the effects port and the browser implementation |
| `src/app/ports.ts` | 4 | what features may import: API client, effects, current user |
| `src/app/router.tsx`, `App.tsx` | 4 | routes, layout, providers; accepts labs routes from the demo entry |
| `src/main.tsx` | entry | demo bootstrap behind `VITE_DEMO`, dynamic import before render |
| `src/mocks/demo.tsx` | 5 | starts MSW, mounts the toolbar, exposes `window.__demo` to the checks |
| `src/mocks/scenarios.ts` | 5 | the three axes, URL and sessionStorage, per-endpoint scoping |
| `src/mocks/respond.ts` | 5 | `handle()` wrapper: persona, permissions, validation, network scenarios, latency, response validation |
| `src/mocks/handlers/` | 5 | server-honest handlers and the coverage report |
| `src/mocks/db.ts`, `seeds.ts`, `random.ts`, `clock.ts` | 5 | typed store, deterministic validated seeds, seeded generator, mock time |
| `src/mocks/query.ts` | 5 | `filterBy`, `searchBy`, `sortBy`, `paginate` over declared fields |
| `src/mocks/effects.ts`, `toolbar.tsx`, `labs.tsx` | 5 | toast effects, demo toolbar with marker, labs route list |
| `src/labs/items-board/` | labs | a lab screen and its sketch mock |
| `checks/config.mjs` | checks | everything project-specific |
| `checks/lib.mjs` | checks | layout, click and state helpers |
| `checks/*.spec.mjs` | checks | layout, a11y, clicks, flows, contract and coverage, visual |
| `checks/flows/items.flows.mjs` | checks | named flows, each with a `spec` id |
| `checks/baselines.mjs` | checks | agreed states for screenshot baselines |
| `checks/fast.mjs` | checks | the fast check |

Run it standalone: `npm install`, then `npm run demo` and open
`http://localhost:5174/items?as=admin`. Checks: `npm run check:full`.
