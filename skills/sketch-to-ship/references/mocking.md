# Mocking

Load when setting up the mock layer, writing a handler or seed, adding a
scenario, or deciding whether something belongs in labs.

Files: `templates/src/mocks/` and `templates/src/labs/`.

> Library names below (zod, MSW, TanStack Query, Playwright, ESLint) are the
> reference implementation's. Map each to the repo's own choice with
> `stack.md`; the rules hold for any library that fills the role.

## Network mock per mode

| Mode | What answers `/api` | How it starts |
|---|---|---|
| Demo (`npm run demo`, `VITE_DEMO=true`) | The network mock in the browser (MSW service worker in the reference) | `startDemo()` before the first render |
| Product (`npm run dev`, `vite build`) | The real server | no mock code in the bundle |
| Checks, mock mode | The demo | Playwright starts `npm run demo` |
| Checks, real mode | The product on a seeded backend | you start both |

In the reference, the worker script is served by MSW's Vite plugin in `worker-only` mode,
added only when `VITE_DEMO=true`. No `public/mockServiceWorker.js` is
committed, so the product build has no worker file. A demo build (for a
preview deploy) emits it next to the bundle.

Unhandled requests (fonts, assets, third-party calls) pass through:
`worker.start({ onUnhandledFrame: "bypass" })`. MSW 3 renamed this option
from `onUnhandledRequest`.

## The handler wrapper

`handle(transport, endpoint, resolver)` in `respond.ts` builds the MSW
handler from the contract entry (method and path come from the contract, so
URLs stay in one place) and does, in order, for every endpoint:

1. Resolve the scenario for this endpoint id.
2. Apply the network scenario (see below) and realistic latency: 150 to 600
   ms with jitter.
3. Persona: 401 if signed out and the endpoint isn't public; 403 if the
   persona's role lacks the endpoint's permission.
4. Validate query and body with the contract; 422 with field errors if not.
5. `write-fails`: for non-GET, answer 500 now, after the client's optimistic
   update has run.
6. Call the resolver with the db for the scenario's seed.
7. Validate the result against the response schema. A mismatch logs
   `contract-violation ... (mock)` and answers 500, so the checks fail.

The resolver only reads and writes the db, returns data, or returns
`fieldErrors({...})` / `notFound()`.

## Sketch mocks vs server-honest mocks

| | Sketch mock (labs) | Server-honest mock (features) |
|---|---|---|
| Purpose | Imagination | The product's real behaviour |
| Lives | Next to its lab screen, `*.sketch.ts`, `export const sketch = true` | `mocks/handlers/` |
| May do | Anything: invented fields, client-side joins, magic sorts | Only what the contract declares |
| Imported by | Labs only (lint) | The mock layer only |
| Goes through MSW | Not needed | Always |

**Server-honest** means: the declared filters, search, sorts, paging and
field errors, built with the shared helper (`query.ts`): `filterBy`,
`searchBy`, `sortBy` (with an `id` tiebreaker, as SQL would) and `paginate`
(cursor paging). Each takes the list of declared fields, and `sortBy`
throws on an undeclared one. No cross-resource logic: if a screen needs a
join, the contract needs a field or an endpoint, with a `backend` note
saying how the server computes it.

**Promotion** turns a sketch into a feature: write the contract entries the
sketch implied (draft), write server-honest handlers, move the screen into
`features/` with design system parts only, delete the sketch file. If you
can't write the `backend` notes, the idea is too expensive; you found out
before writing any server code.

## In-memory db

A plain typed store (`db.ts`), one per seed: `{ items: Item[], exports: ... }`.
Chosen over a db library because it has no API to learn and the types come
straight from the contract.

- Writes call `save()`, which persists that seed's store to `sessionStorage`.
  A reload or hot update keeps what you just added.
- The store map sits on `globalThis`, so a hot update of a handler module
  doesn't wipe it.
- "Reset data" in the toolbar clears it. Every Playwright test opens a fresh
  browser context, so every test starts on a fresh db.

## Seeds

`seeds.ts`. Rules:

- **Deterministic**: a seeded generator (`random.ts`, mulberry32) and a fixed
  clock start (`CLOCK_START`). No `Math.random`, no `Date.now`.
- **Validated at load** against the contract's schemas. A schema change that
  the seed doesn't follow fails loudly with the zod error, which the layout
  check reports as a blank screen plus an uncaught error.
- **Real-world long text**: full 40-character SHAs, commit ranges, deep
  paths, long names, session ids, names with non-ASCII letters.
- Standard seeds: `default`, `empty`, `large` (500 rows, at the server's
  page size), plus named feature seeds. The template has `long-text`, every
  field at its longest; a product adds things like "trial expired".

## Scenarios: three axes

Set by URL or by the toolbar.

```
?data=empty
?net=slow
?as=viewer
?net=items.list:5xx                 one endpoint only
?net=slow,items.create:write-fails  global value plus an override
```

- **Data**: which seed the db is built from.
- **Network**: transport behaviour on top of a working db: `ok`, `loading`
  (never resolves), `slow` (3 s), `5xx`, `unreachable` (network error),
  `not-found`, `write-fails` (reads work, writes fail after the optimistic
  update, to design rollback). Field errors (422) are not a network
  scenario; handler rules on input trigger them, such as a reserved name.
- **Persona**: `signed-out`, `viewer`, `member`, `admin`, matching the
  contract's roles. Handlers enforce the permission table, so forbidden and
  signed-out states show up as the server would produce them.

Persistence: the URL wins. When the URL has any scenario param, it is copied
to `sessionStorage`; otherwise `sessionStorage` is used. So a scenario
survives navigation and hot reload in that tab, and a pasted link reproduces
it exactly. Changing a scenario in the toolbar rewrites the URL and reloads.

The checks list the axes too (`checks/config.mjs`); the contract check fails
when the two lists drift.

## Clock

`clock.ts`. `clock.now()` = fixed start + toolbar "advance" offset + real
elapsed time. Polled resources compute their state from it
(`progressOf(startedAt, durationMs)`), so an export, import or run finishes
in the demo. The toolbar's "Advance 1 min" moves time without a reload, and
the next poll picks it up. `?clock=frozen` stops real time, for screenshot
baselines and the click check.

## Toolbar and marker

Rendered into its own root outside `<main>`, so the click check ignores it.
Shows a "Demo data" marker, a select per axis, any per-endpoint overrides,
"Advance 1 min" and "Reset data". It is in the mock layer, so the product
never ships it.

## HMR

- Scenario state lives in `sessionStorage`: survives hot reload.
- The db lives on `globalThis` and in `sessionStorage`: survives hot reload
  and full reload; "Reset data" clears it.
- Handlers are created once at start. After editing a handler, reload the
  page so the worker gets the new list.
