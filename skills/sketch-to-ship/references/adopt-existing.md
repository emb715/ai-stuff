# Adopting this in an existing two-app setup

Load when a project already has a separate demo (or prototype) app next to
the product app, and wants to move to one app mocked at the network.

Move one screen at a time. Both apps keep working the whole way; nothing is
a big-bang rewrite.

## Step 0: groundwork (once)

1. **Design system.** If both apps import the same design system package,
   good. If the demo has its own components, move each one into the design
   system as it is needed by a screen being moved, not all up front.
2. **Contract.** Create `contract/` in the product app. Move the API error
   class and any hand-written types there. Write zod schemas for the
   endpoints the first screen uses, with `backend` notes (the backend may
   already exist: describe what it does).
3. **Typed client.** Replace the product's fetch wrapper with the contract's
   client for those endpoints. Map existing error handling to error kinds.
4. **Mock layer.** Add MSW, `mocks/` (db, seeds, scenarios, clock, toolbar)
   and the demo entry flag to the product app. Requests with no handler
   pass through to the real server, so the demo build works from day one and
   gains mocked endpoints screen by screen.
5. **Lint boundaries.** Add `eslint.config.mjs` rules, starting as warnings
   for folders not yet moved, errors for `contract/` and any moved feature.
6. **Checks.** Add the layout and click checks pointed at the demo build of
   the product app.

## Per screen

For each screen, pick the one where demo and product differ most first
(that is where drift already cost you):

1. **Diff the two versions.** List what the demo screen has that the
   product lacks, and the reverse: paging, filters, buttons, empty and error
   states, copy. Decide with the person which behaviour is right. Each
   decision is a `DECISIONS.md` entry. This list is usually the most
   valuable output of the whole migration.
2. **Contract.** Make sure every endpoint the agreed behaviour needs exists
   in the contract, with the declared filters, sorts and paging.
3. **Handlers.** Port the demo's mock data for this screen into a seed
   (deterministic, validated, real-world long text) and write server-honest
   handlers. If the demo did client-side joins or magic sorts, that is
   exactly the logic to push into the contract (new field, new endpoint) or
   drop.
4. **One screen.** Make the product's screen the single version, in
   `features/`, with the agreed behaviour. Mutations write to the mock db, not
   toasts.
5. **Effects.** Anything the demo faked that isn't an API call (redirects,
   installs, clipboard) goes through the effects port.
6. **Checks.** Fast check on the screen; flows for its acceptance criteria
   in mock mode, then in real mode against the existing backend.
7. **Delete the demo app's copy** of the screen. Point any demo links at the
   product app's demo build with the right scenario URL.

Repeat until the demo app has no screens. Then delete it, and drop any
label-scanning or drift heuristics that compared the two apps.

## Things that bite during migration

- **Query keys copied between apps** are often slightly different. Use the
  product's, defined next to the query options in the feature, and fix
  invalidation to match.
- **Demo-only routes** (showcases, playgrounds) become labs routes, which
  register only from the demo entry.
- **Demo data with tidy short text**: replace it with long real-world text
  as you port it. Expect the layout check to find bugs in the product screen
  that the old demo hid.
- **Two auth models**: the demo usually had none. Personas replace it:
  `/api/me` answers per persona and handlers enforce permissions.
- **The product's backend already exists**: then the contract describes it.
  Run the contract check in real mode early; a mismatch is a finding about
  the existing API, not a reason to loosen the schema.

## Done when

- The demo app is deleted.
- Every screen lives once in `features/` and passes the full check suite.
- Boundary lint is at error level everywhere.
