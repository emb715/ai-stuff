---
name: sketch-to-ship
description: "Use when building a product UI feature or a new screen in a web app that talks to its own /api, and the person wants to see and settle it before the backend exists: \"mock it first\", \"demo first\", \"build the screen before the API\", \"let me click through it on localhost\", \"explore this idea\", \"prototype this page\", or a request to try several designs for a feature. Also use when a project has a separate demo or prototype app that drifts from the real one (screens written twice, query keys or error classes copied, a demo screen with paging, filters or buttons the product lacks), or when moving such a setup to one app. Covers exploring freely in labs, iterating live on mock data, a sign-off gate with a frozen contract, then building the backend to that contract. Not for backend-only work, static marketing pages, or a one-off bug fix on an existing screen."
---

# Sketch to ship

Build the screen first, on mock data, in the real app. Settle every screen,
interaction and state with the person on localhost. Then pass a gate. Only
then build the backend.

The demo and the product are **the same app with the same screens**. They
differ in two places only:

1. Where `/api` answers come from: a network-level mock in the demo, the
   real server in the product.
2. One small injected **effects port** for effects that never reach `/api`
   (OAuth redirects, third-party installs, checkout, new windows, clipboard,
   email links). The product does them; the demo shows a toast saying what
   would happen.

There is no `if (demo)` anywhere in a screen.

## Fit it to the repo first

The skill prescribes roles, not libraries: a design system, a query layer,
a schema library for the contract, a network-level mock, a browser test
runner, a linter, a build flag. Before writing code, read the repo and map
each role to what it already uses. Propose a library only for an empty role,
tell the person the choice, and record it. `references/stack.md` has the
role table, what each role must provide, and how to choose.

## Rules

- **One design system.** Screens use only its components and tokens. Lint
  bans raw hex colours. A missing component goes into the design system first.
- **One contract.** Runtime schemas for every endpoint: request, response, field
  errors, permission, and a one-line `backend` note saying how the server will
  compute it. The contract is the only code that knows URLs. Screens call a
  typed client built from it and switch on error `kind`, never on status codes.
  One schema definition gives both the runtime check and the static type.
- **Screens are written once**, in `features/`. They import only the design
  system, the contract and the app's ports. They never read env, call raw
  `fetch`, or import the mock layer. Every read goes through the query layer.
- **Two kinds of mock.** Sketch mocks (in `labs/`, marked `sketch`) can do
  anything and are imported only by labs. Server-honest mocks (for features)
  do only what the contract declares, through a shared query helper. Moving
  from one to the other is **promotion**: if promotion is hard, the idea is
  expensive, and you learn that before any backend work.
- **Every state is reachable by URL.** `?data=…&net=…&as=…` (data seed,
  network behaviour, persona), each optionally scoped to one endpoint
  (`net=items.list:5xx`). Skeleton, empty, error, forbidden, signed-out and
  rollback states are designed, not discovered.
- **Boundaries are lint rules**, not conventions. See
  `templates/eslint.config.mjs`.
- **Mock layer is demo-only.** Loaded by a dynamic import behind a build flag,
  before the app renders. The product bundle never contains it.

## Lifecycle

| Step | What happens | Ends when |
|---|---|---|
| 1. Explore | HTML designs to diverge, labs to converge. Only design system tokens are required. | One direction is chosen |
| 2. Spec | Acceptance criteria, the scenarios that matter on each axis, the controls | The person agrees the list |
| 3. Draft contract | Schemas with `backend` notes. Stays draft through step 5 | Every endpoint the screen needs exists |
| 4. Build | Screen in `features/` from design system parts, server-honest handlers | Fast check passes |
| 5. Iterate live | Person and agent change the demo together. Fast check after each change; spec and `DECISIONS.md` updated with every behaviour change | The person says it is settled |
| 6. Gate | Sign-off checklist below. Contract frozen, baselines saved | Every item passes |
| 7. Backend | Implement the frozen contract. The screen needs no change | Server endpoints exist |
| 8. Prove | Same flows against the real backend with a seed; real responses validate | Flows pass in both modes |
| 9. Done | PR with a spec table and a link to `DECISIONS.md` | Steps 6 to 8 pass |

Detail: `references/live-iteration.md` (steps 1 to 5), `references/gate.md`
(step 6). The step-by-step procedure with commands is the
`sketch-to-ship-feature` playbook.

## The gate

The person signs off only when all of these pass:

- [ ] The contract is complete and every endpoint has a `backend` note.
- [ ] No sketch mock is reachable from `features/` (boundary lint passes).
- [ ] The full check suite passes: every scenario on all three axes renders,
      and every control does something visible.
- [ ] Every acceptance criterion has a flow.
- [ ] `DECISIONS.md` is current, with no open questions.

Then: mark the contract `frozen` in its file and save screenshot baselines of
the agreed states. Any later contract change reopens the gate.

## Checks

- **Fast** (seconds, after every live change): layout check on the changed
  route, default and empty data, light and dark, desktop width, plus the
  boundary lint. `node checks/fast.mjs /route`.
- **Full** (at the gate and in CI): layout, a11y, clicks, flows in both modes,
  contract, coverage, boundaries, visual. `references/checks.md` says what
  each proves and how to read its failures.

## Done when

- Gate passed, backend built to the frozen contract, flows green against the
  real backend on a seed, real responses valid against the contract.
- The PR body has a spec table: each acceptance criterion, then the flow or
  test that proves it, or "not covered" and why. It links `DECISIONS.md`.

## References

Load the one that matches the question:

| Question | Load |
|---|---|
| Which libraries to use; mapping the skill onto this repo's stack | `references/stack.md` |
| Layers, the effects port, boundaries, anti-patterns, why one app | `references/architecture.md` |
| Writing or changing the contract, typed client, error kinds, freezing | `references/contract.md` |
| Network mock setup, db, seeds, scenarios, clock, reset, sketch vs server-honest | `references/mocking.md` |
| Working live with the person on localhost, `DECISIONS.md`, labs to features | `references/live-iteration.md` |
| Running the sign-off, freezing, reopening, baselines | `references/gate.md` |
| What each check proves, wiring, reading failures | `references/checks.md` |
| Moving a separate demo app plus product app to this, screen by screen | `references/adopt-existing.md` |
| The worked React implementation: versions, recipe, gotchas | `references/stack-react.md` |

`templates/` is one worked implementation (React, TanStack Query and Router,
zod, MSW, Playwright) of an "items" resource end to end:
contract, typed client, effects port, demo bootstrap, scenarios, db and
seeds, clock, query helper, toolbar, `DECISIONS.md`, checks, lint rules.
Copy it into a repo on that stack; on another stack, read it for what each
file does and write the equivalent with the repo's libraries.
`templates/README.md` maps each file.
