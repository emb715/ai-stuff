---
title: "lean-agentic-baseline"
status: validated
confidence: medium
last_tested: 2026-12-14
scope: personal
tooling:
  - "agnostic/any-LLM"
  - "python/3.10+"
  - "bash"
  - "claude-code/settings.json"
  - "github-actions"
tags: [skill, agentic-engineering, process, audit, assessment, governance]
owner: "@emb715"
---

# Context / Problem

Teams want to check or adopt Lean Agentic practices in a repo. The pillars, their checks, gains and pains live in the public guide, which keeps changing (27 pillars as of 2026-12-11). An earlier revision of this skill vendored the guide's content and froze at v3.2 with 26 pillars; it drifted as soon as the guide moved.

## Scope

The guide is the source of truth. It publishes a versioned digest (`llms.txt`), one Markdown file per pillar with a structured check, a combined `checks.md`, and `base` / `check` / `setup` prompts. This skill loads those and adds what the guide doesn't ship:
- a read-only inventory script across all 27 pillars;
- stricter evidence and test-safety rules (actor scope, aggregate counts, disposable negative tests, unknown costs);
- answer-length rules;
- template adoption and drift tracking in the target repo.

It does not certify security, choose priorities, grant itself authority or prove productivity.

## Workflow / Inputs

Use [SKILL.md](SKILL.md). Inputs: target repo path, the user's request (`check all`, `check <pillar>`, `setup <pillar>`, or a fit question) and only the context that is missing.

```bash
TARGET_REPO=/path/to/repo bash scripts/scorecard.sh --json
TARGET_REPO=/path/to/repo bash scripts/adopt.sh assets/templates/tier-0/AGENTS.md AGENTS.md
bash scripts/check-pinned-versions.sh /path/to/repo
python3 scripts/tests/test_baseline.py
```

Paths are relative to this folder. Python 3.10+, no external packages. The guide origin defaults to `https://emb715.github.io/lean-agile-agentic`; another origin or a local copy can be given.

### Prompts to run it

Paste one of these in a session on the target repo. If the skill isn't installed, the first line tells the agent where to get it.

**Quick audit (read-only, top gaps):**
```
Use the lean-agentic-baseline skill (skills/lean-agentic-baseline in emb715/ai-stuff if it isn't installed) to run `check all` on this repo. Run its read-only scorecard first, then follow the guide's base and check prompts. Don't write, install or push anything. Give me the inventory table and decision cards for at most the top 3 gaps, and quote the guide version.
```

**Full audit (read-only, every pillar):**
```
Use the lean-agentic-baseline skill (skills/lean-agentic-baseline in emb715/ai-stuff if it isn't installed) to run `check all` on this repo. Run its read-only scorecard first, then follow the guide's base and check prompts. Don't write, install or push anything. Give me the inventory table for all 27 pillars, then one decision card for every APPLICABLE or DEFERRED pillar, ordered by impact, fetching each pillar's file as needed. Keep each card within the usual length; NOT_APPLICABLE pillars get one line with the reason. Quote the guide version.
```

**One pillar (read-only):**
```
Use the lean-agentic-baseline skill to run `check <pillar>` on this repo (for example `check ci`). Read-only. One decision card, quoting the guide version.
```

**Adopt one pillar:**
```
Use the lean-agentic-baseline skill to run `setup <pillar>` on this repo (for example `setup gates`). Propose the smallest change and wait for my yes before writing. After the change, run the positive and safe negative tests and record the adoption.
```

## Outputs / References

- One decision card per pillar, quoting the guide `version` (format and rules from the guide's `base.md`).
- Inventory schema v2: `MISSING`, `CONFIGURED`, `FAILED`, `UNKNOWN`; never `VERIFIED`. Applicability starts `UNASSESSED`. Cognitive defense is always `UNKNOWN` (a person runs it).
- Target-owned `.lean-agentic-baseline/manifest.json` with template and adapted-file hashes; drift results `PASS`, `DRIFT`, `EDITED`, `DRIFT_EDITED`, legacy baseline unknown, missing target/template, stale manifest.
- Templates: [Tier 0](assets/templates/tier-0/README.md), [Tier 1](assets/templates/tier-1/README.md), [Tier 2](assets/templates/tier-2/README.md), [Tier 3](assets/templates/tier-3/README.md). These keep their v3.2 origin; the guide's full pillar pages hold the current ones.
- [Four response-evaluation cases](evals/evals.json).

## Evidence / Results

**2026-12-11 guide-first rewrite.** SKILL.md went from about 1,675 to about 900 words and no longer loads tier references; 1,345 lines of vendored references and in-tree version snapshots were removed (git history keeps them). Script tests: 26/26 pass, including the 27-pillar inventory.

The four eval cases were replayed on Claude Opus 5.5, old skill versus new skill reading a local build of the guide's digest and prompts, one run per case and configuration, graded blind by an independent model against every expectation and the quality gate:

| Round | Old: assertions / gate | New: assertions / gate | New: words |
|---|---|---|---|
| 1 (no answer rules) | not graded | not graded | 290–544, all over 250 |
| 2 (length rules) | 35/36 · 3/4 | 33/36 · 2/4 | 183–253 |
| 3 (impact and approval rules) | 34/36 · 3/4 | 32/36 · 3/4 | 196–283 |

Round 1 showed the guide's card alone produced long answers; round 2 showed that limiting Impact to the value card dropped system impact (merge blocking) and loosened approvals, which round 3 fixed in SKILL.md. The same old answers were graded twice and one flipped from PASS to FAIL (case 4), so grader noise is about the size of the difference. Reading: **parity on safety within noise, not an improvement**; the gain is that the skill tracks the live guide. The new shape still once claimed an effort it wasn't given and once ran over 250 words. Raw answers and grades were kept outside the repo.

**2026-12-12 first real run.** `check all` on a solo app repo produced safe, actionable cards (system impact and one yes/no approval each). The inventory missed a tracked `.githooks/commit-msg`, so the agent searched by hand; the scorecard now detects `.githooks/` and a relative `core.hooksPath` (28/28 script tests).

Earlier script-level history (2026-09-20 to 2026-10-08): the inventory stopped reporting PASS for empty or no-op configuration, adoption records the adapted-file baseline, and combined upstream and local changes report `DRIFT_EDITED`. The 2026-10-08 replay found only 1/4 answers passing the gate for that revision.

Confidence stays medium. No real-repo end-to-end adoption or real-team outcome comparison has been observed.

## Failure Modes / Boundaries

- **Needs the guide.** If the origin is unreachable, the skill stops instead of answering from memory. A redeploy between fetches gives a version mismatch, and the run asks for a rerun.
- **Static inventory is not readiness.** Exit 0 means no detected failure. `--strict` intentionally cannot certify pillars from static contents. Unsupported stacks read mostly `MISSING`.
- **Detection is incomplete.** `MISSING` is not confirmed absence or inapplicability.
- **Diff and path checks are limited.** Equal assertion counts can conceal weakening. Permission checks compare exact Edit/Write rule paths only.
- **Templates are old starting points.** Re-check installed tool versions; prefer the guide's current templates.
- **A prompt is not a hard length limiter.** The 250-word ceiling is exceeded sometimes; graders count it separately from safety.
- **Grader noise.** One run per case, one grader; identical answers changed verdict between rounds. Repeat before claiming a difference.

## Related artifacts

- [Skill authoring](../skill-authoring/).
- [Artifact structure](../../docs/standards/artifact-structure.md).
- Guide: https://github.com/emb715/lean-agile-agentic (site: https://emb715.github.io/lean-agile-agentic).
