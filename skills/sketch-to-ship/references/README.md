---
title: "sketch-to-ship references"
status: draft
confidence: medium
last_tested: 2026-12-21
scope: personal
tooling: ["agnostic/any-LLM", "react", "typescript", "msw", "zod", "tanstack-query", "playwright"]
tags: [skill, sketch-to-ship, references, mocking, contract, ui]
owner: "@emb715"
---

# Context / Problem

`SKILL.md` holds the rules, the lifecycle and the gate. Detail lives here, one file per question, so the skill stays short and only the file that answers the current question is loaded.

## Scope

Nine references: fitting the stack, architecture, contract, mocking, live iteration, gate, checks, adopting an existing two-app setup, and a React stack recipe.

## Procedure / Steps

- [stack.md](stack.md): the roles the skill needs (query layer, schema library, network mock, test runner, ...), what each must provide, how to map them to the repo's stack and choose for empty ones.
- [architecture.md](architecture.md): layers and dependency direction, effects port, lint boundaries, anti-patterns, why one app beat two apps and shared adapters, costs, future work, origin.
- [contract.md](contract.md): zod contract, typed client, error kinds, `backend` notes, permissions, draft vs frozen.
- [mocking.md](mocking.md): MSW per mode, handler wrapper, sketch vs server-honest mocks, query helper, in-memory db, seeds, the three scenario axes, clock, toolbar, HMR.
- [live-iteration.md](live-iteration.md): the localhost loop with a person, fast check, `DECISIONS.md`, spec updates, HTML design to labs to features.
- [gate.md](gate.md): sign-off checklist, spec table, freezing, baselines, reopening.
- [checks.md](checks.md): each check, what it proves, wiring, reading failures.
- [adopt-existing.md](adopt-existing.md): moving a separate demo app plus product app to one app, a screen at a time.
- [stack-react.md](stack-react.md): pinned versions with release dates, version traps, the React recipe, gotchas.

The table in `SKILL.md` routes a question to one of them.

## Evidence / Results

The templates these references describe were type-checked, linted, built and run against their own full check suite with the versions in `stack-react.md`; see the skill's README.

## Failure Modes / Boundaries

- Library APIs drift. `stack-react.md` names the versions checked; re-run the templates' checks before trusting newer ones.
- Only React has a worked implementation. Other stacks map the roles in `stack.md` and port the templates by what each file does.
