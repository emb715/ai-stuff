# humans.md — sketch-to-ship

## Origin

Written from a detailed brief by the owner, which distilled what a real product platform learned from running a separate demo app next to the real one (React and TanStack Start). The brief named what worked and must carry over, what hurt and must be fixed, the target architecture, scenarios, lifecycle, gate and checks. This skill generalises it and stays product-agnostic: the source project is named once, in the origin note of `references/architecture.md`, as the brief asked, and nowhere else.

## Design decisions

- **Roles, not libraries** (owner feedback on the first draft, 2026-12-21). The skill names what each piece must provide (`references/stack.md`) and the agent maps it to the repo's stack; zod, MSW, TanStack and Playwright are the reference implementation only. Pinned versions live in `stack-react.md` for that implementation.

- **One app mocked at the network** over two apps or shared screens with injected adapters. Reasoning is in `references/architecture.md`; the short form is that the drift class disappears when there is nothing to drift from, and the only adapter left is the effects port.
- **Zod as the single contract source, no codegen.** One language, inferred types, runtime validation on both sides of the wire (client validates responses, mock handlers validate their own output). OpenAPI is an optional export.
- **Six error kinds as briefed; schema mismatches are not a seventh.** A response that breaks its schema is a bug, not a designed state, so it is a separate `ContractError` whose console message (`contract-violation`) the checks look for. `invalid` is the 422 / field-error kind, and client-side body validation produces the same kind and shape so forms have one error path. `rejected` covers everything else non-2xx.
- **Plain typed store, not `@mswjs/data`.** Its last stable release is from 2024; a store typed from the contract needs no API and persists to sessionStorage in a few lines.
- **Playwright Test, not bare scripts.** The brief asked for small Node ESM scripts; Playwright Test is still Node ESM (`.mjs` with `// @ts-check`), and it brings parallel workers, the HTML report and `toHaveScreenshot` for the visual check, which would otherwise need a pixel-diff dependency.
- **Scenario matrix defaults to "axes"** (vary one axis at a time). The brief's "every route x theme x data x network x persona" read literally is a cartesian product (112 scenarios per route and theme here); that is available as `CHECK_MATRIX=full` for nightly runs.
- **Click check as the most privileged persona by default** (`clickAs: ["admin"]`), because that persona sees the most controls. Other personas are one config line away.
- **ESLint built-in rules only** (`no-restricted-imports`, `-globals`, `-syntax`), not `eslint-plugin-boundaries`, to stay dependency-light. Cost: ESLint replaces rather than merges rule options across config blocks, so each layer repeats its full list.
- **Code-based routes in the templates** so they type-check without a route generator. File-based routing is covered in `stack-react.md` and by a lint rule.
- **MSW worker via the Vite plugin in demo mode only**, so the product build has no `mockServiceWorker.js` at all, not just an unused one.
- **The playbook is a three-file folder** (`playbooks/sketch-to-ship-feature/`), not the flat `playbooks/sketch-to-ship-feature.md` the brief listed, because the vault's structure standard wins where they clash.
- **Router row added** for the playbook, so "build this screen demo-first" routes to it. Router evals were not re-run for this change.

## Why `draft`

Templates were verified mechanically (type check, lint, build, full check suite, planted violations), but the skill itself has not been used on a real feature with a person, and real mode has never run against a real backend. Promotion to `validated` needs one documented feature taken from explore to done with this skill, with the gate's evidence and the step-8 real-mode run recorded in the README.

## Maintenance notes

- **Versions.** `references/stack-react.md` lists exact versions and dates. To bump: install newer versions in a scratch copy of `templates/`, run `npm run typecheck`, `npm run lint`, `vite build` (and grep the product bundle for "Demo data"), then `npm run check:full`. Update the table and the traps list.
- **Watch for:** typescript-eslint supporting TypeScript 7 (then move to 7); MSW API changes in `worker.start` options and the Vite plugin; TanStack Router changes to `getRouteApi` or `addChildren`; `@axe-core/playwright` peer behaviour.
- **If the click check is flaky**, raise `clickChangeMs` or look for controls whose effect is debounced; don't add retries.
- **Adding a scenario value** means editing `src/mocks/scenarios.ts` and `checks/config.mjs`; the contract check fails if you forget the second.

## Known gaps

- No template for a design system package; the stand-in in `templates/src/design-system/` only exists so the screens compile and render.
- Real-mode auth is described (storage state per persona) but has no template for producing the storage state files.
- No stack recipe for frameworks other than React.
