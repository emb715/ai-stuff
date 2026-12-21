---
title: "Sketch to Ship: one feature"
status: draft
confidence: medium
last_tested: 2026-12-21
scope: personal
tooling:
  - "agnostic/any-LLM"
  - "react (reference)"
  - "playwright"
tags:
  - playbook
  - development
  - ui
  - demo-first
  - mocking
owner: "@emb715"
---

# Purpose

Runs the nine-step sketch-to-ship lifecycle for one product UI feature: explore, spec, draft contract, build, iterate live with the person on a localhost demo, gate (sign-off and frozen contract), backend, prove against the real backend, done. Every step has commands, an exit condition and a fallback.

# Context / Problem

Building the backend before the screens are settled means reworking both when the person finally sees the feature. Building the screens in a separate demo app means writing them twice. The `sketch-to-ship` skill describes an app shape that avoids both; this playbook is the order of work for one feature in that shape.

# Scope

- One feature, one or a few screens, in an app that already follows sketch-to-ship.
- Not for setting up the app shape (copy the skill's `templates/`), moving a two-app setup (the skill's `references/adopt-existing.md`), or backend-only changes.

# When to use

The person wants a new screen or UI feature and wants to see and change it before the backend is built, in an app with the sketch-to-ship contract, mock layer and checks.

Not for: a bug fix on an existing screen; work with no UI; an app without a mock layer (set that up first).

# Preconditions

- A contract, a mock layer, checks and boundary lint are in the app, built with the repo's own libraries (`skills/sketch-to-ship/references/stack.md` maps them; `templates/` is the React version).
- `npm run demo` serves the demo.
- The person can look at the demo during step 5.

# Inputs

None to fill in. The agent asks for the feature idea (or HTML designs) and works through the steps.

# Playbook

See [`playbook.md`](playbook.md). Rules, references and templates: [`skills/sketch-to-ship/`](../../skills/sketch-to-ship/).

# Evidence

No documented run of this playbook yet. Its commands and checks were exercised on the skill's templates (type check, boundary lint, product bundle free of mock code, full check suite of 191 tests on the demo, fast check in about 3 seconds); see the skill's README. Promotion to `validated` needs one feature taken from step 1 to step 9 with the gate evidence and the real-mode result recorded here.

# Failure Modes / Boundaries

- Step 5 depends on the person's attention. Without it, the gate becomes the agent signing off its own work; don't run step 6 without the person.
- The full matrix grows with axes. Keep `axes` mode for PRs and `full` mode for nightly runs.
- Real mode (step 8) needs a seeded backend and per-persona auth state; the playbook names them but the project provides them.
- Out of scope: websockets and realtime, i18n, performance budgets for very large lists.

# Related artifacts

- [`skills/sketch-to-ship/`](../../skills/sketch-to-ship/): the skill this playbook runs.
- [`skills/sketch-to-ship/explainer.html`](../../skills/sketch-to-ship/explainer.html): a visual walk-through of the skill and this playbook together.
- [`playbooks/quick-spec/`](../quick-spec/): when a feature needs a full implementation spec rather than acceptance criteria and a demo.
- [`playbooks/adversarial-code-review/`](../adversarial-code-review/): review the step-9 PR.
