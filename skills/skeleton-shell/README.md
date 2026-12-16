---
title: "skeleton-shell"
status: draft
confidence: medium
last_tested: 2026-04-20
scope: personal
tooling:
  - "agnostic/any-LLM"
  - "any-ui-framework"
  - "react (reference)"
tags:
  - skill
  - loading-state
  - skeleton
  - ux
  - layout-shift
owner: "@emb715"
---

# Purpose

Makes an agent build loading states for data-fetching screens, in any UI framework, as a "skeleton shell": render everything already known on the first frame, fill only the unknown values with shimmer placeholders sized like the real content, and keep one UI for both states so nothing shifts when data arrives.

# Context / Problem

The default way to write a loading state is an early return: `if (data === undefined) return <Skeleton />`. That renders two different pages, a generic skeleton and the real one, and the swap between them is the layout shift and "flash of empty content" users notice. It also hides interactive elements that could have rendered immediately and invites `data!` assertions that compile but crash while loading.

# Scope / When to use

- Adding or fixing a loading state on any screen that fetches data before rendering: web, mobile or desktop, any UI framework.
- When a page "feels slow", shows layout shift on load, or flashes empty content.
- When a component returns a separate skeleton early while its data is `undefined`.
- Writing a new page that fetches data before rendering.
- Not for changing how data is fetched, caching strategy, or Suspense/streaming architecture. The skill improves what renders while a query is pending, not the query.

# Inputs

- The page or component to change, and the query hook(s) it uses.
- Optional: any fast sources for values the page needs (route params, auth, localStorage), so they can seed the first render.

# Procedure / Skill

Use [`SKILL.md`](SKILL.md): the framework-free core. The principle with its anti-pattern in pseudocode, then six steps (derive `loading` from the data layer's own signal, audit what is known before data arrives, one placeholder primitive sized like real content with reduced motion and assistive tech handled, controls that render immediately, seeding from cache, removing the early-return branch) and a checklist.

Framework specifics are in `references/`, loaded only for a matching screen. Only [`references/react.md`](references/react.md) exists: the React pattern, a table mapping Convex, TanStack Query, SWR, tRPC and `fetch` loading flags, a Tailwind `Shimmer`, TypeScript narrowing, effects under StrictMode, and React-specific mistakes.

# Evidence / Results

**Origin.** Captured from a personal skill kept in a local skill vault, where it was registered and passed that vault's automated audit (spec conformance and unicode checks passed; one warning, a false-positive "inline shell block" on a checklist line) on 2026-04-20. Its common-mistakes section reads as distilled from real fixes (eager children in wrapper components, `tsc --noEmit` missing errors that the full build catches, StrictMode double-invoked side effects), but no run is recorded in this repo.

**What was not tested.** No documented run here, no without-skill baseline and no over-trigger check (steps of `_meta/framebook/write-skill/`). That is why the status is `draft`. Promotion to `validated` needs one documented run on a real data-fetching page, with layout shift measured before and after.

# Failure Modes / Boundaries

- **Only React has a reference.** Other frameworks get the core steps and nothing framework-specific; no reference is written for a framework until the skill has been used in it. SwiftUI, for example, has its own idiom (`.redacted(reason: .placeholder)`) that can't be inferred from React.
- **React examples assume Tailwind classes** (`animate-pulse`, `bg-muted/40`, `h-8 w-48`). The pattern is styling-agnostic; the snippets need translating for CSS modules, CSS-in-JS or a design-system `Skeleton` component. Prefer an existing skeleton primitive over adding a new `Shimmer` if the codebase has one.
- **Loading signals differ by library.** The React reference maps Convex, TanStack Query v5, SWR, tRPC and plain `fetch` to their own loading and error flags. A library outside that table, or an older TanStack Query (v4 uses `isLoading` where v5 uses `isPending`), needs its own mapping.
- **Seeding from localStorage can show stale or wrong values** for a frame, and breaks under server rendering where `localStorage` does not exist. Only seed values that are safe to be briefly wrong, and guard for SSR.
- **Shimmer sizing is manual.** A wrongly sized placeholder still shifts layout, just later. The skill says to match real content size but cannot measure it for you.
- **Out of scope: Suspense and streaming.** Pages built on `<Suspense>` boundaries need the same "render the known shell" idea applied at boundary placement, a different design decision this skill deliberately leaves alone.
- **Triggers broadly** ("feels slow" can be a backend problem). If the slowness is in the query itself, this skill only hides it.

# Related artifacts

- [`skills/design-system-first-styles/`](../design-system-first-styles/): reuse an existing skeleton or placeholder component before adding a new one.
- [`skills/skill-authoring/`](../skill-authoring/): the authoring rules this copy was checked against.
- [`_meta/framebook/write-skill/`](../../_meta/framebook/write-skill/): the evaluation needed to promote it to `validated`.
