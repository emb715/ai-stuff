---
title: "sketch-to-ship"
status: draft
confidence: medium
last_tested: 2026-12-21
scope: personal
tooling:
  - "agnostic/any-LLM"
  - "react (reference)"
  - "msw"
  - "zod"
  - "tanstack-query"
  - "playwright"
tags:
  - skill
  - ui
  - mocking
  - demo-first
  - contract
  - msw
owner: "@emb715"
---

# Purpose

Teaches an agent to build product UI features demo-first. A person explores ideas freely, then iterates live with the agent on a localhost demo until every screen, interaction and state is settled on mock data. A gate follows, and only then is the backend built. The demo and the product are the same app with the same screens; they differ only in where `/api` answers come from, plus one small injected port for effects that can't be mocked at the network.

# Context / Problem

Teams that want to see a feature before building its backend usually keep a separate demo app. Every screen is then written twice and drifts: a list screen ships without the demo's paging, filters and "add" button; query keys and the API error class are hand-copied; demo mutations only toast, so nobody designs the list after an add or delete. Heuristic drift scanners catch some of it, not all.

# Scope / When to use

- A new UI feature or screen in a web app that talks to its own `/api`, where the person wants to click through it before the backend exists ("mock it first", "demo first", "prototype this page").
- Exploring several designs for a feature, then converging on one.
- A project with a separate demo or prototype app that drifts from the product, or moving such a setup to one app.
- Not for backend-only work, static marketing pages, or a one-off fix on an existing screen.

# Inputs

- The feature idea, or HTML designs to start from.
- An existing design system (package or folder). The skill adds components to it, it does not replace it.
- Nothing about libraries. The agent reads the repo and maps each role the skill needs (query layer, schema library, network mock, browser test runner, linter, build flag) to what the repo already uses, proposing a choice only for an empty role (`references/stack.md`). The templates are one worked implementation: React, TanStack Router and Query, zod, MSW, Playwright.

# Procedure / Skill

Use [`SKILL.md`](SKILL.md): rules, the nine-step lifecycle, the gate checklist, the two check speeds, done criteria, and a table routing each question to one reference in [`references/`](references/). [`templates/`](templates/) holds copyable files for an "items" resource end to end, mapped in [`templates/README.md`](templates/README.md). The step-by-step procedure for one feature, with commands and checklists, is the [`sketch-to-ship-feature`](../../playbooks/sketch-to-ship-feature/) playbook. [`explainer.html`](explainer.html) is a visual walk-through of the skill and the playbook together, for a person meeting them for the first time.

# Evidence / Results

**Origin.** Generalised from a production platform that ran a separate demo app next to the real one; what worked there (one design system with a raw-colour lint ban, screens reading through the real query layer, a URL state switch with a demo toolbar, long real-world mock text, layout and click checks over every route, spec-linked flows on a seeded backend) is kept, and what hurt (screens written twice, copied keys and error class, toast-only mutations) is what the single-app shape removes. That project's checks and drift problems are the evidence for the rules; this skill as a whole has not yet been run on a feature.

**Templates verified on 2026-12-21** with the pinned versions in `references/stack-react.md`:

- `tsc --noEmit` passes on all templates, including the checks (`// @ts-check`).
- Boundary lint passes on the templates, and reported all 16 planted violations (mock import from a feature, sketch import from the app, upward import from the contract, raw hex, env read, `isDemo`, raw `fetch`, `window.open`, lazy mock import, a labs file under `src/routes`, and others).
- The product build contains no mock code (no toolbar string, no `setupWorker`, no worker file); the demo build has a separate `demo` chunk and the worker script.
- The full check suite ran against the demo: 191 tests (layout on desktop and mobile over 13 scenarios x 2 themes x 3 routes, a11y, clicks, 5 flows, contract and coverage, 7 visual baselines). On the first run it found two real bugs in the templates, both fixed: a 558 px spill into a 380 px mobile width, and a rollback toast lost on an unmounted row. Visual baselines were stable over two repeat runs.
- The click check reported a planted dead button ("nothing visible changed").
- The fast check ran in about 3 seconds for one route.

**Not yet tested.** A live iteration session with a person; real mode (flows and contract against a seeded real backend), since no backend exists for the templates; the adoption guide on a real two-app setup; file-based routing and TanStack Start (described, not run). That is why the status is `draft`.

# Failure Modes / Boundaries

- **One worked implementation.** Only React has templates. On other stacks the agent maps roles and ports the templates by what each file does; that path is described, not tested.
- **The full matrix grows fast.** `axes` mode (one axis at a time) is the default; `full` mode (every combination) is for nightly runs.
- **Mocks can still lie.** The server-honest rule, `backend` notes and real-mode flows reduce it; they don't remove it. A behaviour the server can't match is found at step 8 at the latest.
- **Visual baselines are OS- and font-sensitive.** Take them in the CI image.
- **The click check needs visible feedback within 1.5 s.** Slow effects need a pending state, or `data-check-skip` with a reason.
- **Library APIs drift.** MSW 3 already renamed a start option; TypeScript 7 is not yet usable with typescript-eslint. Re-run the templates' checks before bumping versions.
- **Out of scope for now:** websockets and realtime, i18n, performance budgets for very large lists, review comments on the preview deploy.

# Related artifacts

- [`playbooks/sketch-to-ship-feature/`](../../playbooks/sketch-to-ship-feature/): the lifecycle for one feature, step by step.
- [`skills/skeleton-shell/`](../skeleton-shell/): how to build the loading state each screen shows under `net=loading`.
- [`skills/design-system-first-styles/`](../design-system-first-styles/): the "add it to the design system first" rule in depth.
- [`skills/test-authoring/`](../test-authoring/): broader Playwright testing guidance.
- [`_meta/framebook/write-skill/`](../../_meta/framebook/write-skill/): the evaluation needed to promote it to `validated`.
