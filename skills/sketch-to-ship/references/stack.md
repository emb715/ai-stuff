# Fitting the skill to the repo's stack

Load before writing any code in a repo, and whenever a library choice comes
up. The skill prescribes **roles**, not libraries. Read the repo, map each
role to what it already uses, and propose a choice only where a role is
empty.

## Step 0: read the stack

1. Read the manifest and lockfile (`package.json`, `pubspec.yaml`,
   `Gemfile`, `pyproject.toml`, ...), the build config, and two or three
   existing screens.
2. Fill the role table below with what the repo already uses.
3. For each empty role, pick one option (see "Choosing"), and tell the
   person in one short list before adding anything: role, choice, why.
4. Record the mapping at the top of the app's `DECISIONS.md` (or the repo's
   decision log), so later sessions don't re-decide.

Never swap out a library the repo already uses for a role just because the
reference implementation uses another one.

## Roles

| Role | Must provide | Look for | Reference implementation |
|---|---|---|---|
| UI framework | Components, a way to render a second root (the toolbar) | the app's own | React |
| Design system | Components, tokens, state patterns (skeleton, empty, error, not found, forbidden) | a `ui`/`design-system` package or folder | stand-in in `templates/src/design-system/` |
| Query layer | Cached reads, loading/error states, mutations, invalidation by key, optimistic updates with rollback | TanStack Query (any framework), SWR, Apollo, RTK Query, Pinia Colada, Riverpod | TanStack Query |
| Router | URL search params, typed if possible, a way to add routes at runtime (labs) | the app's own | TanStack Router |
| Contract schemas | Runtime validation and inferred static types from one definition, readable error messages | zod, valibot, ArkType, Effect Schema, TypeBox; pydantic or JSON Schema on other stacks | zod |
| Network mock | Intercept the app's real HTTP calls in the browser (and in Node for SSR), latency, error and network-failure responses, removable from the product build | MSW (any JS framework); a dev proxy or a mock server for non-JS clients | MSW |
| Browser test runner | Parallel runs, viewports, colour scheme emulation, in-page evaluation, screenshots with diffing | Playwright, Cypress, WebdriverIO | Playwright Test |
| Accessibility scanner | Automated per-page scan with impact levels | axe-core bindings for the runner | @axe-core/playwright |
| Lint | Import restrictions per folder, banned globals and syntax | ESLint, Biome, the language's own linter | ESLint built-in rules |
| Build flag | A compile-time constant that dead-code-eliminates the mock layer from the product build | Vite `import.meta.env`, webpack `DefinePlugin`, Next.js `process.env.NEXT_PUBLIC_*`, Dart `--dart-define` | Vite env |

What matters is the capability column. A library that can't do one of
those things (for example a query layer without invalidation by key) leaves
a gap the skill relies on; say so to the person instead of working around it
silently.

## Choosing, when a role is empty

1. Prefer what the repo's ecosystem already pulls in (a framework's own
   recommendation, a library other packages in the monorepo use).
2. Otherwise the reference choice for that role, if it fits the framework.
3. Look up the current stable version before installing, and pick a release
   at least two weeks old. Check its current API: libraries in these roles
   rename options between majors (MSW 3 renamed `onUnhandledRequest`).
4. One choice per role. Two query layers or two schema libraries is a drift
   source of its own.

## What stays the same on any stack

The architecture, rules, scenarios, gate and lifecycle are stack-free:

- one app, screens written once, no `if (demo)`;
- one contract that is the only code knowing URLs, with `backend` notes;
- mocks at the network, server-honest for features, sketch mocks in labs;
- three scenario axes by URL, a clock, a reset;
- an effects port for what never reaches `/api`;
- lint-enforced boundaries;
- layout, click, a11y, flow, contract, coverage and visual checks;
- the gate and the frozen contract.

## Using the templates on another stack

`templates/` and `references/stack-react.md` are one worked implementation,
not the skill. On another stack, read them for **what** each file does (the
handler wrapper's order of checks, the layout check's spill rule, the click
check's "visible change" definition) and write the equivalent with the
repo's libraries. Don't paste React code into a Vue or Svelte app.

The check scripts are the most portable part: they drive a browser and only
need the app to expose the same URL params and, in demo mode,
`window.__demo` (coverage and axes). They work unchanged against any web
framework that renders into a `<main>`.
