Take one product UI feature from idea to shipped, demo-first: explore, settle every screen and state on mock data with the person, pass a gate, then build the backend to a frozen contract. Uses the `sketch-to-ship` skill (`skills/sketch-to-ship/`) for the rules, references and templates; this playbook is the order of work.

## Trigger

A new screen or UI feature in an app that already follows sketch-to-ship (one app, contract, mock layer, checks). For a project that doesn't yet, first map the stack with the skill's `references/stack.md`, then run `references/adopt-existing.md` (two-app setup) or build the mock layer and checks with the repo's own libraries (copy `templates/` when the repo is on the reference stack).

## Preconditions

- The app has a contract, a mock layer, the checks and the boundary lint, built with the repo's own libraries (the skill's `templates/` on the reference stack). The library chosen for each role is recorded.
- `npm run demo` serves the demo on localhost.
- The person is available to look at the demo during step 5.

## Workflow

```
1 Explore -> 2 Spec -> 3 Draft contract -> 4 Build -> 5 Iterate live (loop)
  -> 6 Gate (sign-off, freeze) -> 7 Backend -> 8 Prove -> 9 Done
```

Steps 1 to 6 need no backend. A contract change after step 6 sends you back to step 5.

## Step 1 — Explore

1. Diverge: a few standalone HTML designs, or quick sketches, side by side.
2. Converge: build the chosen direction as a lab: `src/labs/<idea>/`, route `/labs/<idea>` in `src/mocks/labs.tsx`, sketch data in `<idea>.sketch.ts` with `export const sketch = true`.
3. Only design system tokens and components. Data can be invented.

Exit: the person picks one direction.

## Step 2 — Spec

Write, where the project keeps specs:

1. Acceptance criteria with ids (`AC-1`, `AC-2`, ...).
2. For each axis, the scenarios that matter: seeds (`default`, `empty`, `large`, plus any named feature seed), network (`loading`, `5xx`, `unreachable`, `not-found`, `write-fails` where there are writes), personas (who can see and do what).
3. The controls on each screen and what each one does.

Exit: the person agrees the list.

## Step 3 — Draft contract

1. Add endpoint entries in `src/contract/`: schemas for params, query, body, response, the permission, and a one-line `backend` note per endpoint.
2. Declared filters, sorts and paging go in the query schema; that is all a handler may do.
3. Keep `CONTRACT-STATUS: draft`.

```bash
npm run typecheck
```

Exit: every endpoint the screen needs exists, each with a `backend` note.

## Step 4 — Build

1. Seeds: extend `src/mocks/seeds.ts` if the default seed doesn't cover the screen. Deterministic, real-world long text.
2. Handlers: server-honest, in `src/mocks/handlers/`, through `handle()` and the query helper only.
3. Screen: `src/features/<feature>/` with `queries.ts` (keys, query options, mutations, invalidation) and the screen components. Design system parts only; a missing component goes into the design system first. Effects that never reach `/api` go through `useEffects()`.
4. Promote anything taken from the lab; delete the lab and its sketch file once the feature replaces it.
5. Flows: one per acceptance criterion in `checks/flows/<feature>.flows.mjs`, each with its `spec` id and modes.
6. Create `src/features/<feature>/DECISIONS.md` from the template.

```bash
npm run lint
node checks/fast.mjs /<route>
```

Exit: fast check passes.

## Step 5 — Iterate live

Loop until the person says the feature is settled:

1. The person asks for a change or a state. Send a link with the scenario in it, for example `/items?net=items.list:5xx` or `/items?as=viewer`.
2. Make the change.
3. Run `node checks/fast.mjs /<route>`. Fix failures before showing the change.
4. Behaviour changed: update the acceptance criteria, the flow, and add a `DECISIONS.md` entry (date, decision, why, rejected) in the same round.
5. Contract needed: edit the draft, re-run `npm run typecheck`, update handlers and seeds.

Exit: the person says it is settled, and `DECISIONS.md` has no open questions.

## Step 6 — Gate

```bash
npm run typecheck
npm run check:full
```

Checklist, each with evidence:

- [ ] Contract complete; every endpoint has a `backend` note (coverage check passes).
- [ ] No sketch mock reachable from `features/` (`npm run lint` clean).
- [ ] Full check suite passes: every scenario on all three axes renders; every control does something visible.
- [ ] Every acceptance criterion has a flow (build the spec table: criterion, flow or "not covered" and why).
- [ ] `DECISIONS.md` current, no open questions.

On the person's sign-off:

1. Set `CONTRACT-STATUS: frozen <date>` and `contractStatus = "frozen"`.
2. List the agreed states in `checks/baselines.mjs`, then `npm run baselines`. Commit the images.
3. Add a "Gate passed" entry to `DECISIONS.md`.

Exit: all items pass and the person signed off.

## Step 7 — Backend

1. Implement each endpoint as its `backend` note says, to the frozen schemas and permission table.
2. Provide a seed for the real backend that matches the flows' expectations, and a reset (for `REAL_RESET_URL`) if possible.
3. The screen should need no change. If it does, that is a contract change: reopen the gate.

## Step 8 — Prove

```bash
npm run dev                  # product, against the real backend
npm run check:real           # flows + contract in real mode
```

Exit: every flow marked `real` passes, and no real response breaks the contract.

## Step 9 — Done

Open the PR. Its body carries:

- the spec table (criterion, then the flow or test that proves it, or "not covered" and why);
- a link to `DECISIONS.md`;
- the gate's check results and the real-mode result.

## Outputs

- A feature in `src/features/<feature>/`, written once, with `DECISIONS.md`.
- Frozen contract entries with `backend` notes.
- Server-honest handlers and seeds.
- Flows linked to acceptance criteria; screenshot baselines of the agreed states.
- The backend implementation and a PR with the spec table.

## Verification

- [ ] `npm run check:full` green at the gate, baselines committed.
- [ ] Contract marked frozen, unchanged since the gate (or the gate re-run).
- [ ] `npm run check:real` green against the seeded backend.
- [ ] PR body has the spec table and links `DECISIONS.md`.

## Failure / Rollback

| Situation | Do |
|---|---|
| Fast check fails during step 5 | Fix before showing; never hand the person a known layout bug |
| A sketch can't be made server-honest | The idea is too expensive as drawn; go back to step 1 or 2 with that finding |
| A gate item fails | Fix it, or change the spec with the person and record it; no waivers |
| The contract must change after the gate | Set it to draft, record why, return to step 5, re-run the gate |
| A real-mode flow fails at step 8 | The server or the contract is wrong; fix the server first, change the contract only through a reopened gate |
| Visual diff after the gate | Bug: fix. Intended: re-baseline with a `DECISIONS.md` entry |
