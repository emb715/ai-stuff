---
name: skeleton-shell
description: "Use when adding or fixing loading states on any screen that fetches data before it can render: web, mobile or desktop, any UI framework (React, Vue, Svelte, Angular, SwiftUI, Compose, Flutter and others). Trigger when the user says \"loading skeleton\", \"skeleton screen\", \"loading state\", \"shimmer\", \"placeholder\", \"improve the loading UX\", \"feels slow\", \"layout shift on load\" or \"flash of empty content\", or asks to make a screen feel faster without changing the data fetching. Also trigger on code that returns a separate spinner or skeleton early while data is loading, such as `if (data === undefined) return <Skeleton />`, because that pattern causes layout shift and is exactly what this skill fixes. Use proactively when writing any new screen that fetches data before rendering. Not the `react-loading-skeleton` npm package."
---

# Skeleton shell

Render **everything you know immediately**. Replace only the parts you don't
know yet with placeholders shaped like the real content. The screen should look
structurally identical whether data has loaded or not, so nothing shifts when
it arrives.

**The anti-pattern** (any framework):
```text
✗ if loading: show <generic skeleton>      ← screen A
  else:       show <real screen>           ← screen B, layout jumps
```

**The pattern:**
```text
✓ show <real screen>, where each unknown value is
      loading ? <placeholder sized like it> : value
  and every control renders, disabled while loading
```

## Framework references

The steps below hold for every UI framework. Framework-specific code, the
loading flags of each data library, and framework traps live in references.
Load the one that matches the screen being changed:

| Screen is written in | Load |
|---|---|
| React (`.jsx`/`.tsx`, imports `react`) | `references/react.md` |

No other framework has a reference yet. For anything else, apply the steps
with that framework's own idioms (for example SwiftUI's
`.redacted(reason: .placeholder)`), and check its data library's docs for
how it reports loading, not-found and error.

---

## Step 0 — Derive `loading` from the data layer's own signal

Loading, not-found and error are three different states. Find how the data
layer reports each one before writing any placeholder. "Value is empty" is
not a reliable loading signal: many libraries leave the value empty on error
too, which shows a placeholder forever on a failed request. Handle error and
not-found before rendering the shell; the shell only covers loading.

## Step 1 — Audit what you know before data arrives

Walk through the screen and sort every element:

| Category | Examples | What to do |
|---|---|---|
| **Always known** | Navigation, back links, static labels, layout structure | Render immediately — no changes |
| **Known from cache / URL / auth** | User role from local storage, user ID from auth, route params | Render immediately using the cached value |
| **Unknown until the query resolves** | Title from the DB, metadata fields, body text, counts | Placeholder sized to match the real content |
| **State-dependent** | Favorite status, archived flag, permissions | Render with a safe default, disable interactions |

The more you put in the first two categories, the better the shell feels.

## Step 2 — One placeholder primitive

One small component used everywhere, so placeholders look the same across
screens. Reuse the design system's skeleton component if one exists.

- **Size it like the real content.** A title placeholder has the title's
  height and a typical width; body text gets several lines of varying width.
  A wrongly sized placeholder still shifts layout, just later.
- **Hide it from assistive tech** (`aria-hidden="true"` on the web, the
  platform's equivalent elsewhere). Announce loading once at screen level if
  needed, not per placeholder.
- **Respect reduced motion.** Stop the pulse or shimmer animation when the OS
  asks for less motion (`prefers-reduced-motion` on the web,
  `accessibilityReduceMotion` / "Remove animations" on mobile). The
  placeholder stays as a static block, so layout is unchanged.

## Step 3 — Controls render immediately

Buttons and inputs that act on the data:
1. Always render — never hidden behind the loading state.
2. Are disabled while loading, so they can't act on data that isn't there.
3. Look disabled, so the user sees the control exists but can't use it yet.

An element whose visibility depends on the data (an "Archive" button hidden
for archived items) renders while loading, then hides if the data says so.

## Step 4 — Seed fast values from cache

Values that are slow to fetch but rarely change (user tier, preferences,
feature flags) can render on the first frame from local storage, the route or
the auth session, and be confirmed or corrected when the query resolves. Seed
only values that are safe to be briefly wrong, and guard for server rendering
where client storage doesn't exist.

## Step 5 — Remove the early-return loading branch

After the steps above, delete the separate loading screen. The only early
exits that belong are:

- not authenticated → redirect
- loaded and not found → not-found screen
- error → error state

Everything else renders the full screen, with placeholders filling the gaps.

---

## Checklist before shipping

- [ ] No layout shift — test with the network throttled (e.g. "Slow 3G")
- [ ] Placeholder sizes match the real content
- [ ] All controls render immediately and are disabled while loading
- [ ] `loading` comes from the data layer's own signal; loading, not-found and error stay separate
- [ ] Placeholders hidden from assistive tech
- [ ] Placeholder animation stops under reduced motion
- [ ] Framework reference applied, if one exists for this framework
