# Contract

Load when writing or changing an endpoint, the typed client, error handling,
or the draft/frozen status.

Reference files: `templates/src/contract/` (`http.ts` core, `permissions.ts`,
`items.ts`, `me.ts`, `index.ts` registry).

> Library names below (zod, MSW, TanStack Query, Playwright, ESLint) are the
> reference implementation's. Map each to the repo's own choice with
> `stack.md`; the rules hold for any library that fills the role.

## One schema source

Each endpoint is one `endpoint({...})` call:

```ts
list: endpoint({
  id: "items.list",                      // stable id: scenarios and checks use it
  method: "GET",
  path: "/api/items",                    // the only place this URL appears
  query: ItemListQuery,                  // declared filters, sorts, paging
  response: ItemPage,
  permission: "items:read",              // or "public"
  backend: "SQL on items with an index on (org_id, status, created_at); cursor on (created_at, id)",
}),
```

- `params`, `query`, `body` and `response` are schemas from one schema
  library (zod in the reference). Types are inferred from them; nothing is
  written twice.
- No codegen chain. An OpenAPI document can be exported from the schemas
  later if another team needs one; it is an output, never the source.
- The 422 body shape is shared: `FieldErrors = { fieldErrors: Record<field, string[]> }`.

## The `backend` note

One line per endpoint: how the server will compute the answer. Name the
table, the index, the paging key, the cache. Examples:

- "Primary key lookup scoped by org_id."
- "Insert into items; unique index on (org_id, lower(name)) gives the 422 on duplicates."
- "Job row lookup; downloadUrl is a signed URL valid for 10 minutes."

If you can't write the note, the screen is asking for something the server
can't do cheaply. Change the design or the contract now, not after the
backend is half built. The coverage check fails on a missing or trivially
short note.

## Typed client

`createClient(contract, transport)` turns every endpoint into a function:

```ts
api.items.list({ query: { status: "active" } }, signal)   // Promise<ItemPage>
api.items.get({ params: { id } })                          // params required
api.items.create({ body })                                 // body required
```

The client:

1. Validates `params`, `query` and `body` with the contract's schemas. A
   body that fails throws an `ApiError` of kind `invalid` with field errors,
   the same shape a server 422 gives, so a form has one error path.
2. Builds the URL from `path` and the transport's `baseUrl`.
3. Maps failures to an `ApiError` kind.
4. Validates every response against its schema. A mismatch logs a message
   starting `contract-violation` and throws a `ContractError`.

It lives in the contract so the URLs stay in one place. The app creates the
one configured instance in `app/ports.ts`.

## Error kinds

Screens switch on `error.kind`, never on HTTP status.

| Kind | When | Screen shows |
|---|---|---|
| `unauthenticated` | 401 | signed-out state, sign-in action |
| `forbidden` | 403 | "you don't have access" |
| `not-found` | 404 | not-found state |
| `unreachable` | network error, timeout, CORS | offline state with retry |
| `invalid` | 422, or client-side validation | field errors next to inputs |
| `rejected` | any other non-2xx, including 409 and 5xx | generic error with retry |

The QueryClient's retry default skips `unauthenticated`, `forbidden`,
`not-found` and `invalid`: retrying them only delays the state the person
must see. `ApiError` is registered as TanStack Query's default error type,
so `query.error` is typed.

A response that breaks its schema is not a seventh kind. It is a bug in the
server or the mock, not a state a person designs for, so it is a separate
`ContractError` that checks look for.

## Permissions

`permissions.ts` maps each permission to the roles that hold it. The same
table drives three things: the server's checks (step 7), the mock handlers'
403/401 for the current persona, and what a screen renders (`can(role,
"items:write")`). Rename roles to the product's own.

## Draft and frozen

The registry file carries a status line:

```ts
// CONTRACT-STATUS: draft
export const contractStatus: "draft" | "frozen" = "draft";
```

- **Draft** (steps 3 to 5): change it freely while iterating. Every change
  that alters behaviour gets a `DECISIONS.md` entry.
- **Frozen** (from the gate): set `CONTRACT-STATUS: frozen <date>` and
  `contractStatus = "frozen"`. The backend is built to this exact file.
- **Reopening**: any change to a schema, path, permission or `backend` note
  after freezing reopens the gate. Set it back to draft, make the change,
  and run the gate again (`gate.md`). A CI step can fail when files under
  `contract/` change while the status says frozen and the PR has no
  "reopen gate" label; that is optional.

## Changing the contract while iterating

1. Edit the schema and the `backend` note.
2. Type check: every screen and handler using it now fails to compile where
   it must change.
3. Update handlers (server-honest) and seeds; seeds fail at load if they no
   longer match.
4. Run the fast check.
5. Add the `DECISIONS.md` entry and update the acceptance criteria.
