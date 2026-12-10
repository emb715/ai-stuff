# NFR measurement

Each NFR row: method, threshold (with source), measured value, environment, result. Thresholds come from the spec. When the spec has none, use the default below, mark the row `provisional`, and list it as a spec gap so the spec author sets a real number.

| Area | Method | Default threshold (provisional) |
|---|---|---|
| Page load | Navigation timing or a Lighthouse run on a production build, 3 runs, median | LCP ≤ 2.5 s, CLS ≤ 0.1 |
| Interaction | Time from action to visible result in the trace | INP ≤ 200 ms; feedback within 100 ms |
| API latency | Network log timings for the story's requests | p95 within spec; flag > 1 s |
| Payload | Transferred bytes for the feature's route | no regression vs base build |
| Accessibility | axe scan + keyboard walk (see ux-checklist.md) | zero serious/critical; WCAG 2.2 AA |
| Security | Response headers, auth on every new endpoint (call it unauthenticated and as the wrong role), no secrets in client bundle or logs | denied calls return 401/403 and no data |
| Resilience | Throttle to slow 3G, go offline mid-flow, server error injection if available | user sees a state and can recover; no data loss |
| i18n | Long strings, RTL if supported, locale formats | no overflow; correct formats |
| Privacy | What the feature logs and sends to third parties (network log) | nothing beyond the spec |

Rules:

- Performance measured on a dev server, or on a preview that differs from production in infra, is a condition, not a pass.
- Compare against the base build when the spec says "no regression": probe the base SHA with the same steps.
- Write the exact command or query used, so the corroborator can rerun it.
