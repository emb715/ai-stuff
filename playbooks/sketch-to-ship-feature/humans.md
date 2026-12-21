# humans.md — sketch-to-ship-feature

## What this is

The step-by-step companion to the `sketch-to-ship` skill: the nine lifecycle steps for one feature, each with commands, an exit condition and a fallback. The skill holds the rules and the reasoning; this file holds the order of work, so an agent can follow it without loading every reference.

## Origin

Written with the skill, from the same brief. The brief asked for a flat `playbooks/sketch-to-ship-feature.md`; the vault's structure standard requires a three-file folder, and the brief itself said vault conventions win.

## Design decisions

- **Commands are the templates' npm scripts** (`demo`, `check:fast`, `check:full`, `check:real`, `baselines`), so the playbook stays short and the scripts are the single place to change a command.
- **Exit conditions per step** rather than a single checklist at the end, because steps 1, 2 and 5 end on the person's word, and that needs to be explicit.
- **No waivers at the gate.** A failing item is fixed or the spec changes with a `DECISIONS.md` entry. A waiver path would turn the gate into a formality.
- **Routed by the artifact router** (row and manifest entry added), for requests to build a UI feature demo-first. The skill also triggers on its own description.

## Maintenance

- If the skill's templates rename a script or move a file, update the commands here.
- Promote to `validated` after one documented run, step 1 to 9, with gate evidence and the real-mode result in the README.
