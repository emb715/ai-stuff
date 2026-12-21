# Live iteration

Load when working with a person on localhost: exploring, building the first
version of a screen, or changing it together until it is settled (lifecycle
steps 1 to 5).

## The loop

The person watches the demo (`npm run demo`, port 5174 in the templates).
The agent edits code. Each round:

1. The person says what to change, or points at a state ("what does this
   look like when the list fails?"). Open that state by URL and send them
   the link: `/items?net=items.list:5xx`.
2. The agent makes the change.
3. The agent runs the **fast check** on the changed route:
   `node checks/fast.mjs /items`. Seconds: boundary lint, plus the layout
   check for default and empty data, light and dark, desktop width.
4. If it fails, fix before showing. The person should never be the one to
   find text spilling out of a card.
5. If behaviour changed, update the spec's acceptance criteria and add a
   `DECISIONS.md` entry in the same round, not at the end.
6. If the change needs the contract, edit the draft (`contract.md`, last
   section).

Keep rounds small. One visible change per round lets the person react to it.

## What counts as a behaviour change

Anything a flow could assert: what a control does, which states exist, what
data is shown, ordering, paging, permissions, copy that carries meaning
(error and empty-state text). Spacing and colour within design system tokens
are not; they don't need a `DECISIONS.md` entry.

## DECISIONS.md

One per feature, in the feature folder. Template:
`templates/src/features/items/DECISIONS.md`. Newest first. Each entry:

- **Date** and a short title.
- **Decision**: what the screen does now.
- **Why**: the reason, in the person's words when possible.
- **Rejected**: what was considered and not chosen. This is the part people
  forget and later re-propose.
- **Spec**: which acceptance criterion changed, and the flow that proves it.

An "Open questions" section sits at the top. The gate needs it empty.

When the person decides something in conversation, write it down then.
Reconstructing decisions at the gate loses the "rejected" half.

## Spec updates

The spec lives where the project keeps specs (an issue, a doc, a
`SPEC.md` next to the feature). Acceptance criteria have ids (`AC-1`) so
flows can name them in their `spec` field. When a round changes behaviour:

- edit or add the criterion;
- add or update the flow in `checks/flows/<feature>.flows.mjs`;
- note it in the `DECISIONS.md` entry.

## From HTML design to labs to features

Three stages, each converging more:

| Stage | Medium | For | Rules |
|---|---|---|---|
| HTML design | A standalone HTML file or design tool | Diverging: ten options fast | None. Throw most away |
| Labs | `src/labs/<idea>/` with sketch mocks, route under `/labs/...` in the demo | Converging on real design system components | Design system tokens and components only; data can be invented |
| Features | `src/features/<feature>/` with server-honest handlers | The product screen | All the rules |

Moving from labs to features is **promotion** (`mocking.md`). While
promoting:

- A one-off component from the lab either moves into the design system (with
  its states) or is replaced by existing parts. It never moves into the
  feature as a private component.
- Every invented field becomes a contract field with a `backend` note, or
  goes away.
- The lab and its sketch file are deleted once the feature exists.

## Starting a feature (steps 1 to 4 in practice)

1. Explore: HTML designs or a lab. Show the person options side by side.
2. Spec: write acceptance criteria. For each axis, list the scenarios that
   matter for this screen (which seeds, which network failures, which
   personas). List the controls.
3. Draft contract entries with `backend` notes.
4. Build the screen in `features/`, write server-honest handlers, add a seed
   if the default one doesn't cover the screen, run the fast check.

Then the loop above until the person says it is settled, and on to the gate
(`gate.md`).

## Working agreements worth stating at the start

- The agent always sends a link with the scenario in it, not "switch the
  toolbar to ...".
- The agent runs the fast check before saying "done".
- The person can ask "what states haven't we looked at?" The answer comes
  from the axes: walk every network scenario and persona on the screen.
