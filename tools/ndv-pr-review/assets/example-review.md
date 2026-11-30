# Example review

The comment below was posted by the [GitHub workflow](../templates/ndv-pr-review.yml) on a test PR that changed a rate limiter's admit rule from `tokens >= 1` to `tokens > 0` (one line). The run took about 6.6 minutes and cost 0.66 USD at list price, on the action's default model. The PR got the label `ndv-review:fixes-needed`. Only the PR number and repository-specific names were changed.

### ndv-pr-review — PR #42

**Verdict: merge after fixes (0 Critical, 2 Warning, 1 Suggestion).** Risk: low. On the normal path the change does what its title says: a caller holding part of a token is now served. Sustained rate and burst are unchanged from base. The overshoot is at most one request per window. The two warnings are a missing test and a Retry-After value that no longer matches the new admit rule.

#### Fix order
1. Add a test that refills less than one token and expects 200 (Warning 1).
2. Make the wait formula match the admit rule (Warning 2).
3. Update the bucket comment (Suggestion).

#### limiter.allow — layer: api, op: extends
Why this matters: the api layer is where requests are admitted or refused, so a change here alters what every caller sees. The op "extends" means existing behaviour is widened rather than replaced, so the old cases must keep passing and the new case needs its own test.

**Warning 1** | internal/api/limits_test.go:32-35 | limiter.allow | No test covers the new behaviour. TestAPI_RateLimitIsPerToken refills 30s at 3/min (1.5 tokens). That passes under both `>= 1` and `> 0`, so reverting this PR leaves the suite green. This breaks the repository's test-first rule. Fix: add a case that refills under one token (10s at 3/min = 0.5) and asserts 200. Confirm it fails on base first. (ndv-review, verified)

**Warning 2** | internal/api/limits.go:67-71 | limiter.allow | Retry-After and the 429 message overstate the wait. Admission now needs tokens > 0, but wait is still `(1 - tokens)/perMinute`, which assumes a whole token. At 3/min a refused caller is told ~20s more than needed. At the default 600/min the 1s floor hides it. Fix: change to `wait := time.Duration(-b.tokens / l.perMinute * float64(time.Minute))` and keep the 1s floor in `wrap`. (ndv-review, ndv-secure, verified)

<details><summary>Suggestions (1)</summary>

**Suggestion** | internal/api/limits.go:21-22,67-68 | limiter.allow | The comment "a burst of one minute's allowance" no longer states the invariant. The balance may now dip below zero by less than one token. Fix: update the comment to say so, or clamp the balance. (ndv-review)
</details>

<details><summary>Already on base (3)</summary>

- internal/api/limits.go callerKey: a fresh Authorization value per request gets a fresh full bucket each time, and buckets are unbounded until the 1-minute sweep. Smallest fix (ndv-architect): cap bucket count with an address-key fallback, plus a one-line amendment to the decision record. Not part of this PR.
- Behind a reverse proxy every caller shares one address key (consistent with the rejection of trusting X-Forwarded-*; document it).
- OPTIONS requests bypass the limiter.
</details>

<details><summary>Run details</summary>

- Fleet: ndv-fleet 1.8.0. Classification confidence: medium (scoped map built from the touched file).
- Primitive: limiter.allow (api, extends). Files: internal/api/limits.go (+1 -1).
- Tests (base vs head, `task test`): done. Both runs ended ok in the last 10 lines kept; full output was truncated, so no head-only failure is proven absent beyond those. Nothing failing on head and not on base was seen.
- Flow dispatch: ndv-review, ndv-secure. Verification: 0 Critical verified, 2 Warnings verified (2 confirmed, 0 rejected, 0 on base).
- Handoffs: ndv-tester (add sub-token refill test) withheld, review is read-only; ndv-build (bucket cap) withheld, review is read-only; ndv-honest (decision record amendment) withheld, review is read-only; ndv-architect (callerKey) dispatched.
- Explain pass: done.
- Steps: 5b done, 6 done, 9 done.
</details>
