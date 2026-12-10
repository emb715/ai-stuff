# Evidence bundle

```
<out>/<feature>/<build-id>/
  manifest.md        target, parity, driver, verdict, conditions
  story.md           stories + coverage matrix + evidence plan
  ledger.md          one row per AC/NFR id
  ux-findings.md
  nfr-results.md
  adversarial.md     every attack tried, including those that held
  defects.md
  runs.md            every run: time (from the report), what changed, result; failed and discarded runs too
  corroboration.md   written by the corroborator
  hashes.txt         written by scripts/hash-bundle.mjs
  replay/            playwright.config.ts, *.spec.ts, README (how to run)
  captures/          S1-03-after.png, S1-run.webm, S1-trace.zip, S1.har, console.log, server.log
```

## manifest.md

```
# Probe: <feature>

| Field | Value |
|---|---|
| Build id | <sha / deployment id> (re-checked at end: <same/changed>) |
| URL | |
| Environment | local / preview / staging |
| Start command / lockfile hash | |
| Auth | <mechanism name, never the value> |
| Driver | Playwright MCP / browser extension / playwright script / Maestro |
| Spec | <path or issue>, revision <sha> |
| Started / finished | <ISO times> |

## Parity
<table from environments.md>

## Verdict
VERIFIED | VERIFIED_WITH_CONDITIONS | NOT_VERIFIED

## Conditions
| Item | Why unverified | Risk if wrong | Owner |
```

## ledger.md

```
| Id | Criterion (observable) | Severity | Method | State | Anchor | Corroborated |
|---|---|---|---|---|---|---|
| AC1 | … | P0 | story S1-1 | pass | captures/S1-01-after.png; replay/orders.spec.ts "AC1 …" | confirmed |
| AC6 | … | P1 | none | unverified | unobservable as written | n/a |
```

Methods: `story` (driven step), `replay` (named test), `instrumented` (log/metric/data query, write the query), `manual`.

## defects.md

One block per defect: id, violated row, severity, steps to reproduce against the frozen build, expected, observed, capture, destination. A defect without reproduction steps on the named build is a rumor.

## Privacy

Captures can hold personal data. Use test accounts and seeded data. Blur or drop any capture showing real data, and keep the bundle out of git (CI artifact, or a gitignored folder).
