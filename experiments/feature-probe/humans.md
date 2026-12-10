# feature-probe: maintenance notes

## Origin

2026-12-10. The owner asked for a concept covering agentic feature design end to end (preview, options, decisions, specs, issues, execution, review, testing) with the focus on a final probe and corroboration phase: prove the feature on a real local or preview build, review UI/UX and the flow, write a user story that covers the ACs and NFRs, and leave reproducible evidence. A design pass mapped every stage to existing vault artifacts and found only the last one missing. The owner chose to start it as an experiment packaged as a Claude Code plugin.

## Design decisions

- **Separate from acceptance-verification, not a v2 of it.** That playbook is already long and has no runs. The story and the UX pass are useful on their own (`--story-only`). The ledger rules and verdict names are copied so the two stay compatible.
- **Replay script is mandatory.** A narrative plus screenshots cannot be rerun; a Playwright spec can, and its `AC<n>` test titles plug into `tools/e2e-web` and `skills/test-authoring`.
- **Corroboration as an agent with a clean context.** Independence is the point, so it gets only the bundle and the URL. The separate skill lets it run in another session or on another model.
- **No `VERIFIED` without corroboration.** `--no-corroborate` caps the verdict at `VERIFIED_WITH_CONDITIONS`.
- **Tool-agnostic driver.** Playwright MCP, a browser extension, the built-in browser or a script. Playwright is the reference because its trace and video are the best evidence available today.
- **Default NFR thresholds are provisional.** They exist so a missing number becomes a visible spec gap instead of a skipped row.

## Pilot lessons (2026-12-10)

- The corroborator earned its place on the first run: it confirmed every verdict and still found six errors in the bundle, two of them numbers the prober wrote from memory. Hence rule 6 (numbers from files only) and `runs.md`.
- Storage can rewrite images after upload. Hash before the move, `--verify` after, and keep a tarball when images change.
- Replay tests written during the probe carry the prober's guesses about the DOM. Two of eleven were wrong on the first run. Logging that is cheap and tells the corroborator where to look.

## Maintenance

- Plugin agents inherit the session's tools; if a host strips browser tools from subagents, the corroborator reports `NOT RUN` and the verdict is capped.
- Keep `references/` in step with acceptance-verification's states and verdicts if that playbook changes.
- Promotion to `tools/` or `playbooks/` needs 2 to 3 recorded pilots in README Results. Not in the artifact router while in experiments/.
