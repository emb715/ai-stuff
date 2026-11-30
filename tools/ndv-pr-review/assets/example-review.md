# Example review

A test PR changed a rate limiter's admit rule from `tokens >= 1` to `tokens > 0` (one line). The [GitHub workflow](../templates/ndv-pr-review.yml) reviewed it in about 6.6 minutes for 0.66 USD at list price, on the action's default model, and set the label `ndv-review:fixes-needed`.

The comment below has the findings, fixes and evidence of that run, laid out in the 0.11.0 format ([summary-format.md](../skills/ndv-pr-review/references/summary-format.md)). The run itself used 0.10.0, whose explain pass joined everything into paragraphs. Only the PR number and repository-specific names were changed.

---

## ndv review: Merge after fixes

![verdict: merge after fixes](https://img.shields.io/badge/verdict-merge%20after%20fixes-d4a017?style=for-the-badge) ![risk: low](https://img.shields.io/badge/risk-low-2f6f5e?style=for-the-badge) ![critical: 0](https://img.shields.io/badge/critical-0-lightgrey?style=for-the-badge) ![warning: 2](https://img.shields.io/badge/warning-2-d4a017?style=for-the-badge) ![suggestion: 1](https://img.shields.io/badge/suggestion-1-0969da?style=for-the-badge) ![tests: passed](https://img.shields.io/badge/tests-passed-2f6f5e?style=for-the-badge)

The change does what its title says: a caller holding part of a token is now served. Sustained rate and burst are unchanged from base, and the overshoot is at most one request per window.

**Shape:** `limiter.allow` api extends · 1 file, +1 −1

### Fix order

| # | Severity | Where | Fix |
|---|---|---|---|
| 1 | Warning | `internal/api/limits_test.go:32` | Add a test that refills less than one token and expects 200 |
| 2 | Warning | `internal/api/limits.go:67` | Make the wait formula match the admit rule |

### `limiter.allow` (api, extends)

> The api layer is where requests are admitted or refused, so a change here alters what every caller sees. "Extends" widens existing behaviour: the old cases must keep passing and the new case needs its own test.

#### Warning 1: no test covers the new behaviour

`internal/api/limits_test.go:32-35` · found by ndv-review · verified

- **Problem:** `TestAPI_RateLimitIsPerToken` refills 30s at 3/min (1.5 tokens), which passes under both `>= 1` and `> 0`. Reverting this PR leaves the suite green, which breaks the repository's test-first rule.
- **Fix:** add a case that refills under one token (10s at 3/min = 0.5 tokens) and asserts 200. Confirm it fails on base first.

#### Warning 2: Retry-After overstates the wait

`internal/api/limits.go:67-71` · found by ndv-review, ndv-secure · verified

- **Problem:** admission now needs `tokens > 0`, but the wait is still `(1 - tokens)/perMinute`, which assumes a whole token. At 3/min a refused caller is told about 20s more than needed. At the default 600/min the 1s floor hides it.
- **Fix:** compute the wait from the deficit and keep the 1s floor in `wrap`:

  ```go
  wait := time.Duration(-b.tokens / l.perMinute * float64(time.Minute))
  ```

<details>
<summary>Suggestions (1)</summary>

- `internal/api/limits.go:21-22` (ndv-review): the comment "a burst of one minute's allowance" no longer states the invariant, since the balance may now dip below zero by less than one token. Fix: update the comment to say so, or clamp the balance.

</details>

<details>
<summary>Already on base (3)</summary>

- `internal/api/limits.go` callerKey (ndv-architect): a fresh Authorization value per request gets a fresh full bucket each time, and buckets are unbounded until the 1-minute sweep. Smallest fix: cap the bucket count with an address-key fallback, plus a one-line amendment to the decision record.
- `internal/api/limits.go` (ndv-secure): behind a reverse proxy every caller shares one address key. This follows the decision not to trust `X-Forwarded-*`; document it.
- `internal/api/limits.go` (ndv-secure): OPTIONS requests bypass the limiter.

</details>

<details>
<summary>Run details</summary>

| | |
|---|---|
| Fleet | 1.8.0, 3 dispatches: ndv-review, ndv-secure, ndv-architect |
| Classification | medium (map built on the spot from the touched file) |
| Tests | `task test`: passed on base, passed on head. Output was truncated to the last 10 lines; no head-only failure was seen in them. |
| Verification | 2 confirmed, 0 rejected, 0 merged as duplicates, 0 moved to base |
| Explain pass | done |

| Primitive | Layer | Op | Critical | Warning | Suggestion |
|---|---|---|---|---|---|
| `limiter.allow` | api | extends | 0 | 2 | 1 |

- Handoff withheld, review is read-only: ndv-tester (add the sub-token refill test).
- Handoff withheld, review is read-only: ndv-build (bucket cap).
- Handoff withheld, review is read-only: ndv-honest (decision record amendment).

</details>

<sub>ndv-pr-review 0.11.0</sub>
