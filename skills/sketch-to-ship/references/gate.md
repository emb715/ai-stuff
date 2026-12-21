# Gate

Load when the person thinks a feature is settled, when running the sign-off,
or when a frozen contract needs to change.

## Before asking for sign-off

Run everything yourself first. The person signs off on results, not on a
promise.

```bash
npm run typecheck
npm run check:full        # lint (boundaries) + every Playwright check
```

Then walk the checklist and report each item with its evidence.

## Checklist

| # | Item | How to check | Evidence to show |
|---|---|---|---|
| 1 | The contract is complete, and every endpoint has a `backend` note | Coverage check (`contract.spec.mjs`, "coverage") | its pass line |
| 2 | No sketch mock is reachable from `features/` | `npm run lint` | zero errors |
| 3 | Every scenario on all three axes renders, at desktop and mobile, light and dark | Layout check, full matrix | pass count |
| 4 | Every control does something visible | Click check | pass count, per route |
| 5 | Every acceptance criterion has a flow | Compare the spec's AC ids with the `[AC-n]` test titles | the spec table (below) |
| 6 | `DECISIONS.md` is current, with no open questions | Read it | the "Open questions" section is empty |

Accessibility (axe, no critical violations) and the contract check (mock
responses and seeds valid) run in the same suite and must pass too.

A failing item is not waived at the gate. Either fix it or change the spec
with the person and record that in `DECISIONS.md`.

## The spec table

Build it now; it goes in the PR body at the end.

| Criterion | Proved by | Mode |
|---|---|---|
| AC-1 Add an item and see it at the top | flow "add an item and see it at the top of the list" | mock + real |
| AC-3 Reserved name shows a field error | flow "a reserved name shows a field error..." | mock |
| AC-7 Export link expires after 10 min | not covered: server behaviour, tested in backend unit tests | |

"Not covered" is allowed with a reason. A blank is not.

## Sign-off

When every item passes and the person agrees:

1. **Freeze the contract.** In `contract/index.ts` set
   `// CONTRACT-STATUS: frozen 2026-01-20` and `contractStatus = "frozen"`.
2. **Save baselines.** List the agreed states in `checks/baselines.mjs` (at
   least default, empty, loading, one error and one restricted persona per
   screen, light and dark where they differ), then `npm run baselines`.
   Commit the images under `checks/__baselines__/`.
3. **Record it.** A `DECISIONS.md` entry: "Gate passed", the date, who
   signed off.
4. Commit these three together.

Baselines are taken with `?clock=frozen` and the toolbar masked, so they are
stable between runs. Take them on the same OS and browser CI uses, or
fonts will differ; in CI, run `npm run baselines` once in the CI image and
commit the result.

## After the gate

- The visual check compares the agreed states on every full run. A diff is
  either a bug (fix it) or an intended change (update the baseline, with a
  `DECISIONS.md` entry if behaviour changed).
- The backend is built to the frozen contract (lifecycle step 7). The screen
  should need no change; if it does, that is a contract change.

## Reopening

Any change to the contract after freezing reopens the gate: a schema, a
path, a permission, or a `backend` note.

1. Set the status back to `draft`, with a `DECISIONS.md` entry saying why.
2. Change the contract, the handlers, and the screen if needed.
3. Run the whole gate again, including baselines for any state that changed.
4. Freeze again.

If the backend is already partly built, list what the change breaks on the
server side in the same `DECISIONS.md` entry, so the backend work is
re-planned rather than discovered.
