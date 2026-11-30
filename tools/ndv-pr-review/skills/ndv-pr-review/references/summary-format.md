# Summary format

One block, in this order. Omit any section that has nothing in it.

````markdown
<!-- ndv-pr-review sha=<head sha> -->
## ndv review: <Fix before merge | Merge after fixes | Ready to merge>

<badge line, see Badges>

<one or two sentences: what the change does to the system and the main reason for the verdict>

**Shape:** `<primitive id>` <layer> <op>[ · `<primitive id>` <layer> <op>] · <n> files, +<added> −<removed>

### Fix order

| # | Severity | Where | Fix |
|---|---|---|---|
| 1 | Critical | `<file:line>` | <the change, one line> |
| 2 | Warning | `<file:line>` | <the change, one line> |

### `<primitive id>` (<layer>, <op>)

> <one sentence: why this layer and op matter for this change>

#### <Critical | Warning> <n>: <the finding as a short title>

`<file:line>` · found by ndv-<agent>[, ndv-<agent>] · verified

- **Problem:** <what goes wrong, for whom, and the evidence>
- **Fix:** <the change>. When the fix is code, put it in a fenced block on its own lines under this bullet.

<details>
<summary>Suggestions (<n>)</summary>

- `<file:line>` (ndv-<agent>): <finding>. Fix: <the change>.

</details>

<details>
<summary>Already on base (<n>)</summary>

- `<file:line>` (ndv-<agent>): <problem that predates this change>. <smallest fix, if one was given>

</details>

<details>
<summary>Run details</summary>

| | |
|---|---|
| Fleet | <version>, <D> dispatches: <agents> |
| Diff | base `<base>@<short sha>` -> head `<short sha>` |
| Classification | <high \| medium (map built on the spot) \| low (stale map)> |
| Tests | <command>: <result on base> on base, <result on head> on head \| not run (<reason>) |
| Verification | <n> confirmed, <n> rejected, <n> merged as duplicates, <n> moved to base |
| Explain pass | <done \| not run (<reason>)> |

| Primitive | Layer | Op | Critical | Warning | Suggestion |
|---|---|---|---|---|---|
| `<id>` | <layer> | <op> | <n> | <n> | <n> |

Handoffs, Deferred and Incomplete, as Flow reported them, one bullet each.

</details>

<sub>ndv-pr-review 0.11.0</sub>
````

Badges: one line of static shields.io images, separated by spaces, in this order. Each is `![<label>: <message>](https://img.shields.io/badge/<label>-<message>-<color>?style=for-the-badge)`, with spaces in the URL written as `%20` and a literal `-` as `--`.

| Badge | Message | Color |
|---|---|---|
| `verdict` | `fix before merge`, `merge after fixes` or `ready to merge` | `b3261e`, `d4a017`, `2f6f5e` (the result label colors) |
| `risk` | `high`, `medium` or `low` | `b3261e`, `d4a017`, `2f6f5e` |
| `critical` | the count | `b3261e` when above 0, else `lightgrey` |
| `warning` | the count | `d4a017` when above 0, else `lightgrey` |
| `suggestion` | the count | `0969da` when above 0, else `lightgrey` |
| `tests` | `passed`, `<n> failing` or `not run` | `2f6f5e`, `b3261e`, `lightgrey` |

Example: `![verdict: merge after fixes](https://img.shields.io/badge/verdict-merge%20after%20fixes-d4a017?style=for-the-badge)`. Without `--post`, in a terminal, print the same values as one plain line instead: `Merge after fixes · risk low · 0 Critical, 2 Warning, 1 Suggestion · tests passed`.

Rules:

- Verdict: any Critical -> `Fix before merge`; Warnings only -> `Merge after fixes`; none -> `Ready to merge`.
- Risk word comes from the verified findings, not from the op: `high` if any Critical, `medium` if any Warning, `low` otherwise. The layers and ops follow it as the change's shape.
- When the op is `adds` or `removes` but no Critical was found, say in the opening sentence that the change is structurally new and was checked at full depth.
- Fix order: every Critical, then every Warning, most severe and most widely felt first. Each row repeats the fix from its finding in one line. Numbers in the Fix order match the numbers in the finding headings.
- One `####` heading per Critical and Warning, numbered in fix order, with the location line and the Problem and Fix bullets under it. Keep each bullet to two or three sentences; split a longer finding rather than writing a paragraph.
- No emoji anywhere in the comment. Severity is carried by the words Critical, Warning and Suggestion and by the badge colors.
- Primitives sort by op (adds, removes, extends, composes), then by Critical count.
- Suggestions, Already on base and Run details are always collapsed.
- The `<!-- ndv-pr-review ... -->` marker is the first line, so the next run can find and update this comment.
