# humans.md — react-loading-skeleton

## Origin

A vault copy of a personal skill that lived as a single flat `SKILL.md` in a local skill vault and in the global skills directory of a harness, outside this repo. It was written to stop agents from adding loading states as a separate early-return skeleton, which is the most common source of layout shift on data-fetching pages. The local vault registered it on 2026-04-20 and its audit passed with one false-positive warning.

## Changes from the original on import

Kept deliberately close to the original. Changes:

- **Description quoted on one line** instead of a YAML folded block, matching the other skills (unquoted or folded descriptions have broken the site build before) and reworded slightly to start with "Use when".
- **✗ / ✓ markers** in place of emoji, matching the other skills in `skills/`. The "⚠️" on the eager-children trap was dropped for the same reason.
- **`data._id` normalised to `data.id`** in one example, so the snippets use one field name throughout.

Nothing project-specific needed removing: the only names are libraries (Convex, SWR, React Query, tRPC) and a generic `app_tier` storage key.

## Why this structure

Three files, per `docs/standards/artifact-structure.md`. No `references/` folder: the skill is one concern at about 290 lines. That is above the 100–180 line target in `skills/skill-authoring/`, mostly code examples. If it grows, the first split is the type-narrowing and side-effect steps (3 and 6) into `references/`, since they are general React hygiene rather than loading-state design.

## Why `draft`

It has no documented run in this repo, and `_meta/framebook/save-artifact/` says a captured but untested artifact is `draft`. It sits in `skills/` rather than `experiments/` because the owner asked for it in the vault as a usable skill, and `skills/skill-authoring/` sets the precedent of a draft skill living here. Skills are not routed by `ai-stuff-artifact-router` (they activate themselves), so no router change was needed.

## Maintenance notes

- To promote to `validated`: run it on one real data-fetching page, record layout shift before and after (DevTools Performance panel or CLS from Lighthouse with throttling), and replace "What was not tested" in `README.md`. Bump `last_tested`.
- The `undefined` = loading / `null` = not found convention is library-specific. If the skill is used mostly with React Query or SWR, add a short mapping table from each library's loading flags to `loading`.
- If React's own guidance on Suspense for data fetching becomes the default in the codebases this is used on, revisit Step 7: the early-return removal may move to boundary placement.

## Known gaps

- No Suspense / streaming SSR coverage.
- No guidance on reduced motion: `animate-pulse` should respect `prefers-reduced-motion`.
- No styling-agnostic version of the `Shimmer` primitive.
