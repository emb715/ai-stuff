---
title: "Feature Probe"
status: draft
confidence: low
last_tested: 2026-12-10
scope: personal
tooling:
  - "claude-code"
  - "playwright"
tags:
  - experiment
  - plugin
  - qa
  - verification
  - evidence
owner: "@emb715"
---

# Hypothesis

An agent can build a feature, pass its tests and pass review, and the feature can still fail its user. Criteria checked one at a time miss the seams between them, nobody looks at the empty and error states, NFRs get a sentence instead of a number, and the only judge is the agent that did the work.

A probe closes that: a user story written from the spec that walks every acceptance criterion and NFR on a real build (local or remote preview), a UI/UX pass, a replay script and captures in one bundle, and an independent session that replays the bundle before anything is called verified. If the probe finds defects the per-criterion ledger and the test suite missed, it earns its cost.

# Context

It is the last stage of an agentic feature workflow whose earlier stages already exist in this vault:

| Stage | Artifact |
|---|---|
| Framing, options, decisions | [product-brief](../../playbooks/product-brief/), [brainstorming](../../playbooks/brainstorming/), [decision-making](../../playbooks/decision-making/) |
| Specs and issues | [issue-to-ready-specs](../../playbooks/issue-to-ready-specs/), [quick-spec](../../playbooks/quick-spec/), [issues-to-roadmap](../../skills/issues-to-roadmap/) |
| Execution | [raa](../../playbooks/raa/), [implementation-orchestration](../../playbooks/implementation-orchestration/), [issue-to-pr](../../playbooks/issue-to-pr/) |
| Review | [adversarial-code-review](../../playbooks/adversarial-code-review/), [ndv-pr-review](../../tools/ndv-pr-review/) |
| Testing | [test-authoring](../../skills/test-authoring/), [e2e-web](../../tools/e2e-web/) |
| Runtime verification | [acceptance-verification](../../playbooks/acceptance-verification/) |
| **Probe and corroboration** | this experiment |

[acceptance-verification](../../playbooks/acceptance-verification/) already gives the per-criterion ledger, the three states and the verdict vocabulary; this plugin reuses them. What it adds: the probe story, the UI/UX pass, NFR methods and thresholds, the evidence bundle with a replay script and hashes, local and preview environment handling, and corroboration by an agent that sees only the bundle.

# Scope

In: web features with a running build reachable from the session, local or preview. Mobile through Maestro is described but untested.

Out: fixing defects (routed out), writing the spec (route gaps back to the author), load testing, production monitoring.

# Usage

```
/plugin marketplace add emb715/ai-stuff
/plugin install feature-probe@ai-stuff

/feature-probe http://localhost:3000 --spec docs/specs/orders.md
/feature-probe https://<preview-url> --spec 123 --story-only
/corroborate-probe probe/orders/<build-id>
```

Contents:

- [skills/feature-probe/SKILL.md](skills/feature-probe/SKILL.md): steps P0 to P9 (freeze, story, evidence plan, run, UX, NFR, adversarial, bundle, corroborate, verdict).
- [skills/feature-probe/references/](skills/feature-probe/references/): story format, evidence bundle layout, UX checklist, NFR methods and default thresholds, local and preview environments.
- [skills/feature-probe/scripts/hash-bundle.mjs](skills/feature-probe/scripts/hash-bundle.mjs): hashes the bundle and fails when a ledger row points to a missing capture or a `pass` row has no anchor. Node only, no dependencies.
- [agents/probe-corroborator.md](agents/probe-corroborator.md): the independent replay agent.
- [skills/corroborate-probe/SKILL.md](skills/corroborate-probe/SKILL.md): run the corroborator later, in another session or with another model.

A browser is needed: a Playwright MCP server, a browser extension tool, or `npx playwright` with a local Chromium.

# Results

## Pilot 1, 2026-12-10: the vault's own site

Target: the playbooks catalog on the Astro site in `_meta/site`, production build served locally with `astro preview`, at a pinned commit. A short spec was written for the pilot: 7 ACs (find, list with status, deprecated marking, purpose, procedure, way back, not-found) and 4 NFRs (axe, keyboard, 390 px layout, performance with no threshold). The prober followed the skill by hand in one session (Playwright script as driver); the corroborator ran as a separate subagent given only the bundle path and the URL. The bundle is not in the repo.

- **Story:** 2 stories, 11 ids, all covered. One spec gap: the performance NFR had no threshold, so a provisional one was used.
- **Replay:** 10/11 tests pass. All 7 ACs pass; the automated accessibility NFR fails (contrast on footer, draft badge and deprecated row; unlabeled checklist checkboxes; a link distinguished only by color).
- **Found outside the per-criterion ledger:** a playbook shown as `validated` next to an Evidence section that says TODO; no not-found page in the build, so production shows the host's generic 404 (the AC passed only on the local server, caught by the parity table); two index entries titled with raw slugs; the playbooks README index missing 2 of 16 playbooks; the local preview server returns a stack trace for an encoded `..%2f` path (local only). A ledger-only run would have reported the 7 AC passes and the axe failure, and none of these.
- **Replay script bugs:** the first run failed 2 ACs because of test assumptions (CSS-uppercased status text; a purpose heading that is not in the accessibility tree). Fixed on the same build and logged in `runs.md`.
- **Corroboration:** CONFIRMED all 11 rows, by replay (10/11, identical axe output) and a hand walk of 9 steps at 390 px. It also found 6 errors in the prober's bundle: a run window written from memory, an LCP range copied from an earlier run, two axe violations left out of the summary, a story viewport the replay did not use, an unrecorded first run, and every PNG failing its hash. The PNGs had been re-encoded by the storage they were copied to; the scratch originals matched 54/54. These led to rules 6 and 7 in the skill, `runs.md`, and `hash-bundle.mjs --verify`.
- **Cost:** corroborator about 104k tokens, 25 tool calls, 3 minutes. The probe itself took about 15 minutes.

Limits of this pilot: one static site with no forms, auth or writes; the same model wrote the spec, the story and the probe; the skill was followed by hand, not loaded as an installed plugin (headless Claude Code was not available); the Playwright MCP and browser-extension drivers are untested.

# Failure modes

- **Self-grading.** If the corroborator gets the probe's conversation, it agrees with it. Pass it only the bundle and the URL.
- **`unverified` rounded up to `pass`.** `hash-bundle.mjs` fails on a `pass` row with no anchor; a ledger with no `unverified` rows on a non-trivial feature is suspect.
- **Story written from the code.** It then checks what was built, not what was asked. Write it before reading the implementation.
- **Preview drift.** A redeploy mid-run voids earlier captures; the build id is checked at the start and the end.
- **Performance on a dev server.** Reported as a condition, never a pass.
- **Personal data in captures.** Test accounts and seeded data only; the bundle stays out of git.
- **Cost.** A full probe with captures, UX pass and corroboration is long. `--story-only` lets the story be reviewed before the run.
