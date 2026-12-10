---
name: corroborate-probe
description: "Replays an existing feature-probe evidence bundle against its build and confirms or contests each row, without seeing the session that produced it. Use when asked to corroborate, re-check or independently verify a probe bundle, or when invoked as /corroborate-probe."
argument-hint: "<bundle-dir> [--url <target>]"
---

# corroborate-probe

Arguments: `$ARGUMENTS`

Run this in a fresh session, ideally with a different model from the one that ran the probe, so the check is independent.

1. Resolve the bundle folder and the target URL (from `--url`, else from `manifest.md`).
2. Dispatch the `probe-corroborator` agent with only those two values. If agents are not available here, follow its instructions yourself: [../../agents/probe-corroborator.md](../../agents/probe-corroborator.md).
3. Report Overall, then the rows that are not `confirmed`, then whether the story was usable by a stranger. Point to `corroboration.md`.

Do not change the verdict in `manifest.md` yourself; tell the user which rows should move to `unverified` and let them rerun `/feature-probe` P9.
