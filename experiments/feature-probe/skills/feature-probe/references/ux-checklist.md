# UI/UX pass

Walk the captures and the live build. One finding per problem, with severity, step, viewport and capture.

## States
- Empty (no data yet), loading (slow network: throttle), error (server 500, validation), success, partial (some items fail), long content (long names, many rows).
- Each state tells the user what happened and what to do next.

## Flow
- No dead ends: from every screen in the story there is a clear next step or way back.
- Input survives back, refresh and validation errors.
- Destructive actions ask for confirmation or can be undone.
- Double submit is prevented or harmless.
- The URL reflects the state when sharing or reloading should work.

## Copy
- Uses the spec's terms for the same concepts, consistently.
- Error messages name the problem and the fix, not an error code.
- Buttons say what they do ("Save order", not "OK").

## Layout, per viewport
- No horizontal scroll, overflow or clipped text at the narrow viewport.
- Primary actions visible without hunting; touch targets large enough on mobile.
- Nothing hidden behind sticky headers, keyboards or cookie banners.

## Accessibility
- Automated scan (axe-core via `@axe-core/playwright`, or the driver's equivalent) on every distinct screen. Record serious and critical violations.
- Keyboard-only walk of the whole story: reachable, visible focus, logical order, no traps, Escape closes dialogs.
- Every control has an accessible name; images that carry meaning have alt text; status changes are announced (live region) where the spec needs it.
- Text contrast meets the spec's level (default WCAG 2.2 AA).

## Consistency
- Colors, spacing, type and components come from the design system rather than one-off values.
- Similar actions look and behave the same across the feature.

## Severity
- P0: blocks the story or breaks an AC/NFR (for example, a keyboard trap when the spec requires keyboard access).
- P1: a user will likely fail or give up without help.
- P2: friction, but the user gets through.
- P3: polish.
