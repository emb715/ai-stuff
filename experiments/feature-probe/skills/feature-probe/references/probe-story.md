# Probe story

A probe story is a user journey written from the spec, not the code. It exists because criteria checked one at a time miss the seams: AC2 passes, AC5 passes, and the path from one to the other dead-ends.

## Ids

- Keep the spec's ids when it has them. Otherwise number `AC1…` in spec order and `NFR-<AREA>-<n>` (PERF, A11Y, SEC, REL, I18N, PRIV…).
- Quote the source line and its location for every id.
- A "must not" criterion keeps its id and is tested in the denied direction.

## Story format

```
## S1: <persona> wants to <goal>

Context: role, starting state, data, device and viewport, network.
Preconditions: what must exist before step 1 (seeded record, logged-in user).

| # | Action | Expected (observable) | Ids | Captures |
|---|---|---|---|---|
| 1 | Open /orders | Orders list shows 3 seeded orders, newest first | AC1 | S1-01-after.png |
| 2 | Click "New order" | Form opens with focus on the first field | AC2, NFR-A11Y-1 | S1-02-after.png |
| … | | | | |

Alternate paths:
- S1.a: submit with an empty name -> inline error next to the field, no request sent [AC4]
- S1.b: viewer role opens /orders/new -> denied, no form rendered [AC7-neg]

Exit state: the new order is in the list and in the data store with status "draft". [AC5]
```

Expected results must be observable from outside: a visible text, a URL, a status code, a stored value. "Works correctly" is not observable.

## Coverage matrix

| Id | Source | Story steps | Covered? |
|---|---|---|---|
| AC1 | spec.md:12 "…" | S1-1 | yes |
| AC6 | spec.md:20 "…" | none | no: unobservable as written, routed to spec author |

Gate: every id has at least one step, or is listed as a spec gap with a reason.

## How many stories

One per persona or entry point that the spec distinguishes. Merge stories that share every step but the last; split one that needs two personas. Three to five is common for a feature; more is a sign the feature is several features.
