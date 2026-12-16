# humans.md — skeleton-shell

## Origin

A vault copy of a personal skill that lived as a single flat `SKILL.md` in a local skill vault and in the global skills directory of a harness, outside this repo. It was written to stop agents from adding loading states as a separate early-return skeleton, which is the most common source of layout shift on data-fetching pages. The local vault registered it on 2026-04-20 and its audit passed with one false-positive warning.

## Changes from the original on import

Kept deliberately close to the original. Changes:

- **Description quoted on one line** instead of a YAML folded block, matching the other skills (unquoted or folded descriptions have broken the site build before) and reworded slightly to start with "Use when".
- **✗ / ✓ markers** in place of emoji, matching the other skills in `skills/`. The "⚠️" on the eager-children trap was dropped for the same reason.
- **`data._id` normalised to `data.id`** in one example, so the snippets use one field name throughout.
- **Reduced motion.** The React `Shimmer` carries `motion-reduce:animate-none` with a plain-CSS equivalent; the core states the rule for every platform, and the checklist checks it. The original pulsed regardless of the OS setting.
- **Loading signal per library.** The original treated `data === undefined` as loading everywhere, which is Convex's contract. TanStack Query, SWR and tRPC return `undefined` on error too, so that check would shimmer forever on a failed request. The React reference maps each library's own flags, and the core keeps loading, not-found and error separate.

Nothing project-specific needed removing: the only names are libraries (Convex, SWR, React Query, tRPC) and a generic `app_tier` storage key.

## Rename and framework split (2026-12-16)

Imported as `react-loading-skeleton`, renamed to `skeleton-shell` the same day, while still `draft`:

- **Name.** `react-loading-skeleton` is also a popular npm package, so a model could read the skill as "install that package". `progressive-...` was considered and rejected because it suggests progressive or streaming rendering, which is out of scope; `optimistic-...` because it clashes with optimistic updates. `skeleton-shell` names the pattern: a placeholder skeleton inside the real screen's shell.
- **Framework split.** The owner wanted the skill framework-agnostic with React optional. A second opinion (the Honest agent) argued against going agnostic yet: about half the original was React-only, and writing Vue, Svelte or SwiftUI references without real use would be invented content. The resolution takes both: `SKILL.md` keeps only the steps that hold in any framework (audit known values, placeholder sizing, controls, seeding, removing the early return, plus loading-signal and reduced-motion rules), and everything React lives unchanged in `references/react.md`. No other framework gets a reference until the skill has been used there.
- **Cost accepted.** The core's examples are pseudocode, and trigger precision now rests on the description (which still names React, the early-return pattern and the symptoms) rather than on React hooks in the body.

## Why this structure

Three files, per `docs/standards/artifact-structure.md`, plus `references/` with one file per framework. `SKILL.md` is about 120 lines and always loads; a framework reference loads only when the screen is in that framework, which the table in `SKILL.md` routes. Adding a framework means one new `references/<framework>.md` and one table row, after a documented run in it.

## Why `draft`

It has no documented run in this repo, and `_meta/framebook/save-artifact/` says a captured but untested artifact is `draft`. It sits in `skills/` rather than `experiments/` because the owner asked for it in the vault as a usable skill, and `skills/skill-authoring/` sets the precedent of a draft skill living here. Skills are not routed by `ai-stuff-artifact-router` (they activate themselves), so no router change was needed.

## Maintenance notes

- To promote to `validated`: run it on one real data-fetching page, record layout shift before and after (DevTools Performance panel or CLS from Lighthouse with throttling), and replace "What was not tested" in `README.md`. Bump `last_tested`.
- The library table names TanStack Query v5 flags (`isPending`). Check it when a major version of TanStack Query, SWR or tRPC renames its loading flags.
- If React's own guidance on Suspense for data fetching becomes the default in the codebases this is used on, revisit Step 7: the early-return removal may move to boundary placement.

## Known gaps

None open. Suspense / streaming SSR, non-Tailwind examples and frameworks other than React are scope limits, recorded as boundaries in `README.md`.
