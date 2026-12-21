# Checks

Load when wiring the checks into a project, running them, or reading a
failure.

Reference files: `templates/checks/`. Playwright Test, plain ESM JavaScript
with `// @ts-check`, no dependencies beyond `@playwright/test` and
`@axe-core/playwright`. Everything project-specific is in `config.mjs`.
The scripts drive a browser through URLs only, so they work against any web
framework; with another runner (Cypress, WebdriverIO), port the same rules.

## Two speeds

| Speed | When | Command | Scope |
|---|---|---|---|
| Fast | After every live change | `node checks/fast.mjs /items` | boundary lint; layout of the given routes (all routes if none), default and empty data, light and dark, desktop |
| Full | At the gate and in CI | `npm run check:full` | everything below, desktop and mobile |
| Real | Lifecycle step 8 | `npm run check:real` | flows and contract against the product on a seeded backend |

Measured on the templates (3 routes, 4 Playwright workers): fast check
about 3 seconds after the server is up; full suite 191 tests in about 1.5
minutes.

## What each check proves

| Check | File | Proves | Fails on |
|---|---|---|---|
| layout | `layout.spec.mjs` | every route x theme x scenario renders, at desktop and mobile width | text spill, text past a card edge, sideways page scroll, blank main area, uncaught error, console error |
| a11y | `a11y.spec.mjs` | basic accessibility per route and theme | axe violations at the configured impact (`critical`) |
| clicks | `clicks.spec.mjs` | every enabled control in `<main>` does something visible | a click that throws, blanks the screen, or changes nothing |
| flows | `flows.spec.mjs` + `flows/*.flows.mjs` | each acceptance criterion, on mocks and on the real backend | the flow's own assertions, contract violations, uncaught errors |
| contract | `contract.spec.mjs` | mock and real responses match the schemas; seeds load; axes in config match the demo | `contract-violation` or seed errors in the console |
| coverage | `contract.spec.mjs` ("coverage") | every endpoint has a handler and a `backend` note | `window.__demo.coverage()` lists any endpoint |
| boundaries | `eslint.config.mjs` | the import rules in `architecture.md` | any lint error |
| visual | `visual.spec.mjs` + `baselines.mjs` | the agreed states still look as signed off | a pixel diff against the baseline |

## How the checks work

**Scenario matrix.** `config.matrix = "axes"` (default) varies one axis at a
time with the others at their default: with 4 seeds, 7 network scenarios and
4 personas that is 13 scenarios per route and theme. `"full"` runs every
combination (112 per route and theme); use it nightly, not on every PR.

**Layout check.** Opens each URL, waits `settleMs` (900 ms, above the mock's
600 ms maximum latency), then runs one function in the page:

- *Text spill*: any element with visible overflow whose `scrollWidth` is
  wider than its box. Elements that clip or scroll on purpose
  (`overflow: hidden | clip | auto | scroll`, such as a truncating label)
  are skipped. Only the deepest overflowing element is reported.
- *Past a card edge*: for each `cardSelector` element, any text whose
  visible part (after clipping ancestors) ends right of the card.
- *Blank*: `<main>` has no visible text.
- *Errors*: uncaught exceptions and console errors. "Failed to load
  resource" is ignored, because 404 and 500 are expected under failure
  scenarios; the screen's handling of them is what the check looks at.

**Click check.** Lists enabled, visible controls in `<main>`: buttons,
`role=button|tab|switch`, checkboxes, radios, same-origin links, `summary`.
For each one: a fresh browser context, load, snapshot, click, then poll up
to `clickChangeMs` (1.5 s) for a change in any of: URL, number of open
dialogs, body text (toolbar excluded), `aria-pressed|selected|checked|expanded`,
input values. If the click opened a dialog, each control in the dialog is
pressed the same way after replaying the opening click. Runs as the
personas in `config.clickAs` (default `admin`, who sees the most controls),
with `?clock=frozen`. Mark a control that must not be pressed (for example
"sign out everywhere") with `data-check-skip`.

**Flows.** Each flow file exports `flows`: `{ name, spec, modes, scenario,
run }`. The test title is `[AC-n] name`, so the report maps straight onto
the spec table. In real mode, a flow gets a fresh context with the
persona's storage state from `checks/.auth/<persona>.json` if present, and
`REAL_RESET_URL` (if set) is POSTed first to reseed the backend.

**Contract.** The typed client validates every response and logs
`contract-violation` on a mismatch; mock handlers do the same before
answering. The contract check loads every route under every seed and fails
on those messages. In real mode it does the same against the real backend.

**Route discovery.** `config.routes` lists product routes; dynamic segments
(`$itemId`) are filled from `config.params`. Labs routes are read from
`src/mocks/labs.tsx` at collection time. With TanStack file-based routing,
read the route list from the generated route tree instead.

## Wiring into a project

1. Copy `templates/checks/` and add the devDependencies from
   `templates/package.json`.
2. Edit `config.mjs`: routes and params, `mainSelector`, `cardSelector`
   (put `data-card` on the design system's card), how to switch theme, the
   axes (same lists as `src/mocks/scenarios.ts`), `clickAs`.
3. `npx playwright install chromium` (or set `CHROMIUM_PATH` to an existing
   Chromium).
4. Add the scripts from `templates/package.json`.
5. In CI: `npm ci && npm run typecheck && npm run check:full`. Upload the
   HTML report on failure.

## Reading failures

| Message | Usually means | Fix |
|---|---|---|
| `text spills out of <ul.list> ... (558px in 380px)` | A grid or flex child can't shrink below its content (mobile) | `min-width: 0` or `minmax(0, 1fr)` on the track; truncate long values with the design system's truncate component |
| `text crosses the card edge: "..."` | Long unbroken text (SHA, path) inside a card | Truncate, or allow breaking (`overflow-wrap: anywhere`) |
| `page scrolls sideways` | Something is wider than the window | Find the element the spill line names |
| `blank screen` with an uncaught error | The screen threw: often a seed that fails the schema, or `data!` while loading | Read the error line; check the seed and the loading branch |
| `blank screen` under `net=loading` | The screen renders nothing while pending | Render the skeleton shell, not `null` |
| `button "X": nothing visible changed` | A dead control, or its effect takes longer than 1.5 s | Wire it; or show immediate feedback (pending state); or `data-check-skip` with a reason |
| `contract-violation items.list (mock)` | A handler returns a shape the contract doesn't allow | Fix the handler, or change the contract (draft only) |
| `contract-violation items.list:` in real mode | The server's response differs from the frozen contract | Fix the server |
| visual diff | Unintended change, or an intended one not yet re-baselined | Fix it, or `npm run baselines` with a `DECISIONS.md` entry |
| axes mismatch in contract check | `config.mjs` axes differ from `scenarios.ts` | Make them the same |

Two failures the checks caught while the templates were being written,
both real bugs: a list screen that spilled 558 px into a 380 px phone width
(grid items without `min-width: 0`), and a rollback toast that never showed
because it was passed to `mutate(..., { onError })` on a row that the
optimistic update had already unmounted (`stack-react.md`, gotchas).
