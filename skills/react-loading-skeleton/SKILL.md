---
name: react-loading-skeleton
description: "Use when adding loading states to React pages or components that fetch async data (Convex queries, REST APIs, SWR, React Query, tRPC, etc.). Trigger whenever the user says \"loading skeleton\", \"loading state\", \"improve the loading UX\", \"feels slow\", \"layout shift on load\", \"flash of empty content\", or asks to make a page feel faster without changing the underlying data fetching. Also trigger on a component that does an early `if (data === undefined) return <Skeleton />`, because that pattern causes layout shift and is exactly what this skill fixes. Use proactively when writing any new page that fetches data before rendering."
---

# React Loading Skeleton — Optimistic Shell Pattern

## Core principle

Render **everything you know immediately**. Only replace the parts you don't
know yet with shimmer placeholders. The goal is zero layout shift: the page
should look structurally identical whether data has loaded or not.

**The anti-pattern:**
```tsx
// ✗ Two completely different UIs — layout shifts when data arrives
if (data === undefined) return <div className="animate-pulse h-96 w-full" />;
return <RealPage data={data} />;
```

**The pattern:**
```tsx
// ✓ One UI — shimmer fills the gaps, structure never changes
const loading = data === undefined;
return (
  <Layout>
    <h1>{loading ? <Shimmer className="h-8 w-48" /> : data.title}</h1>
    <button disabled={loading}>Save</button>
    {loading ? <TextShimmer lines={12} /> : <p>{data.content}</p>}
  </Layout>
);
```

### Derive `loading` from your library's own signal

`data === undefined` means "loading" only where the library guarantees it, as
Convex's `useQuery` does (`undefined` while loading, `null` for not found).
Other libraries return `undefined` on error too, so `data === undefined` would
show a shimmer forever on a failed request. Use the library's flag:

| Library | `loading` | Not found / error |
|---|---|---|
| Convex `useQuery` | `data === undefined` | `data === null` (your query returns `null`) |
| TanStack Query `useQuery` (v5) | `isPending` | `isError` / `error`; not-found is whatever your query function returns |
| SWR `useSWR` | `isLoading` | `error` |
| tRPC (`api.x.useQuery`) | `isPending` (TanStack Query v5 underneath) | `error.data?.code === "NOT_FOUND"` |
| Plain `fetch` in an effect | your own `status` state | your own `status` state |

```tsx
// ✗ Shimmers forever when the request fails
const loading = data === undefined;

// ✓ Loading, error and data are separate states
const { data, isPending, isError } = useQuery({ queryKey, queryFn });
const loading = isPending;
if (isError) return <ErrorState />;
```

Everything below uses `loading` and assumes errors are handled before the
render. Where it says `data === undefined` or `data === null`, substitute your
library's equivalents from this table.

---

## Step 1 — Audit what you know before data arrives

Walk through the page and categorise every element:

| Category | Examples | What to do |
|---|---|---|
| **Always known** | Navigation, back links, static labels, layout structure | Render immediately — no changes |
| **Known from cache / URL / auth** | User role from localStorage, user ID from auth, route params | Render immediately using cached value |
| **Unknown until query resolves** | Title from DB, metadata fields, body text, counts | Replace with a shimmer sized to match the real content |
| **State-dependent** | Favorite status, archived flag, permissions | Render with `data?.field ?? false` default, disable interactions |

The more you put in the first two categories, the better the skeleton feels.
If a value is available in localStorage, sessionStorage, or a URL param —
use it on first render and let the query confirm/correct it later.

---

## Step 2 — Build a `Shimmer` primitive

One tiny component. Keep it in the same file or in a shared `ui/` file.

```tsx
function Shimmer({ className }: { className?: string }) {
  return (
    <span
      className={`inline-block rounded bg-muted/40 animate-pulse motion-reduce:animate-none ${className}`}
      aria-hidden="true"
    />
  );
}
```

**Respect reduced motion.** A pulsing placeholder is animation the user did not
ask for. Stop it when the OS asks for less motion: `motion-reduce:animate-none`
in Tailwind, or in plain CSS:

```css
@media (prefers-reduced-motion: reduce) {
  .shimmer { animation: none; }
}
```

The placeholder stays visible as a static block, so layout is unchanged.

For text blocks (article body, generated output), use multiple lines of varying
width to mimic real text rhythm:

```tsx
function TextShimmer({ lines = 8 }: { lines?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <Shimmer
          key={i}
          className={`h-3.5 block ${
            i % 5 === 4 ? "w-2/3" : i % 3 === 0 ? "w-full" : "w-5/6"
          }`}
        />
      ))}
    </div>
  );
}
```

**Size the shimmer to match the real content.** A title shimmer should be
roughly `h-8 w-56`. A metadata value should be `h-4 w-24`. Get it wrong and
you still get layout shift — just a different kind.

**Eager children evaluation — a common trap:**

If you pass children to a wrapper component that gates on `loading`, the
children are still evaluated at the call site before the wrapper can gate them:

```tsx
// ✗ data.url evaluates eagerly — crashes while loading
<MetaField loading={loading}>{data!.url}</MetaField>

// ✓ guard inside children so the expression only evaluates when safe
<MetaField loading={loading}>
  {!loading && <a href={data.url}>{data.urlDomain}</a>}
</MetaField>
```

---

## Step 3 — Narrow types correctly

TypeScript can't narrow through a `const loading = data === undefined` variable.
It doesn't know that `!loading` implies `data !== undefined`. Use explicit
guards inside **function bodies**, and optional chaining in **JSX expressions**.

```tsx
// ✗ TypeScript still sees `data` as possibly undefined after this guard
const loading = data === undefined;
async function handleSave() {
  if (loading) return;
  await save(data.id); // error: data is possibly undefined
}

// ✓ Explicit type guard narrows correctly
async function handleSave() {
  if (!data) return; // TypeScript now knows data is defined below
  await save(data.id); // fine
}
```

```tsx
// ✓ JSX patterns
<h1>{loading ? <Shimmer className="h-8 w-48" /> : data.title}</h1>

<button aria-pressed={data?.isFavorited ?? false}>Favorite</button>

{!loading && data.description && <p>{data.description}</p>}
```

**Never use `data!` (non-null assertion)** to silence TypeScript in loading
states. `data!.url` compiles fine but crashes at runtime if `data` is
`undefined`. Always guard explicitly.

---

## Step 4 — Handle interactive elements

Buttons that trigger mutations should:
1. **Always render** — no conditional render based on loading state
2. Have `disabled={loading}` to block interaction while data loads
3. Use `opacity-40` and `cursor-not-allowed` on disabled so the user sees the
   button exists but can't use it yet

```tsx
<button
  onClick={() => data && toggleFavorite({ id: data.id })}
  disabled={loading}
  className="... disabled:opacity-40 disabled:cursor-not-allowed"
>
  {data?.isFavorited ? "Favorited" : "Favorite"}
</button>
```

For elements that depend on data to know if they should show at all:

```tsx
{/* Show while loading (we don't know yet) + show when not archived */}
{(loading || !data?.isArchived) && (
  <button onClick={() => data && archive({ id: data.id })} disabled={loading}>
    Archive
  </button>
)}
```

---

## Step 5 — Seed fast values from cache

If a page needs values that take time to fetch (user tier, preferences, feature
flags), seed them from a fast source so the UI renders correctly on frame 1:

```tsx
// Seed from localStorage on first render.
// The query will confirm/correct once it resolves.
const [tier, setTier] = useState<string>(
  () => localStorage.getItem("app_tier") ?? "free"
);

useEffect(() => {
  if (user?.tier) {
    setTier(user.tier);
    localStorage.setItem("app_tier", user.tier);
  }
}, [user?.tier]);
```

Route params (`useParams`) are available immediately — use them for anything
that doesn't need the server. If the page title is derivable from the URL,
show it immediately instead of a shimmer.

---

## Step 6 — Side effects belong in effects, not in render

Never call `window.history.replaceState`, `document.title = ...`, or any other
DOM side effect directly in the render function body. It runs on every render
and behaves unpredictably under React 18 StrictMode (which double-invokes
renders in development).

```tsx
// ✗ Side effect in render — runs every render, breaks StrictMode
if (shouldClearState) {
  window.history.replaceState(null, "");
}

// ✓ Side effect in useLayoutEffect — runs once after first paint,
// guarded by a ref so StrictMode double-invoke is safe
const didRunRef = useRef(false);
useLayoutEffect(() => {
  if (shouldClearState && !didRunRef.current) {
    didRunRef.current = true;
    window.history.replaceState(null, "");
  }
}, []); // eslint-disable-line react-hooks/exhaustive-deps
```

Use `useLayoutEffect` (not `useEffect`) when the side effect must happen before
the browser paints — e.g. wiping history state so a reload doesn't re-trigger
an action.

---

## Step 7 — Remove early-return loading branches

After applying the above, delete the separate loading-state early return.
The only early returns that belong are:

- Auth check: `if (!user) { navigate("/login"); return null; }`
- Not-found: `if (data === null) return <NotFound />;`

```tsx
// ✓ Correct structure for a data-fetching page
if (!authLoaded) return null;                  // auth not ready yet
if (!user) { navigate("/login"); return null; } // not authenticated
if (data === null) return <NotFoundPage />;     // loaded, doesn't exist

// From here: data is undefined (loading) or the real object
const loading = data === undefined;
// Render the full page in both cases — shimmer fills the gaps
```

Keep loading, not-found and error as three separate states. With Convex:
- `undefined` = query hasn't resolved yet (loading)
- `null` = query resolved and the record doesn't exist (not found)

With other libraries, use their flags (see the table under Core principle).
Never conflate them.

---

## Checklist before shipping

- [ ] No layout shift — test with network throttled to "Slow 3G" in DevTools
- [ ] Shimmer sizes match real content (title height, text line count, etc.)
- [ ] All interactive buttons render immediately with `disabled={loading}`
- [ ] No `data!` assertions — all access guarded with `if (!data)` or `data?.`
- [ ] No side effects in the render body — use `useEffect` or `useLayoutEffect`
- [ ] Build passes with `npm run build` (not just `tsc --noEmit` — see below)
- [ ] `aria-hidden="true"` on all shimmer elements
- [ ] Shimmer animation stops under `prefers-reduced-motion`
- [ ] `loading` comes from the library's own loading signal; loading, not-found and error stay separate

---

## Common mistakes

**Using `tsc --noEmit` to verify.** In projects that use composite TypeScript
(`tsc -b`) or Vite, `tsc --noEmit` skips errors that the full build catches.
Always verify with `npm run build` or whatever the project's build command is.

**Non-null assertions hiding loading bugs.** `data!.url` compiles fine but
crashes at runtime when `data` is `undefined`. Remove all `!` from
loading-state code and replace with explicit guards.

**Shimmer the wrong size.** If your shimmer for a title is `h-4 w-32` but the
real title is `h-8 w-56`, you get layout shift when data arrives — just delayed
by the shimmer duration. Measure the real content and size the shimmer to match.

**Eager children in wrapper components.** Covered in Step 2 — the child
expression `data.url` evaluates at the call site before the wrapper's `loading`
prop can gate it. Always guard the expression inside the children.

**Side effects during render.** Covered in Step 6 — `replaceState`,
`document.title`, or any DOM mutation in the render body runs on every render
and breaks under StrictMode. Move to `useLayoutEffect` with a ref guard.
