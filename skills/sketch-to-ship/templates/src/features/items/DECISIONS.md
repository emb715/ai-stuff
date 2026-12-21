# Items: decisions

One entry per behaviour change agreed while iterating on the demo. Newest first.
The gate needs this file current, with nothing under "Open questions".

## Open questions

- (none)

## Decisions

### 2026-01-15: Delete is optimistic, with rollback

- **Decision:** the row disappears on click. If the server refuses, it comes back and a toast says so.
- **Why:** deletes are rare and almost always succeed; waiting 300 ms for a spinner felt slow in the demo.
- **Rejected:** a confirm dialog (two clicks for a reversible soft delete); a spinner on the row.
- **Spec:** AC-4 updated. Flow `delete rolls back when the server refuses`.

### 2026-01-14: Paging is "Load more", not numbered pages

- **Decision:** cursor paging with a "Load more" button, 25 per page.
- **Why:** the server pages by cursor on (created_at, id); numbered pages would need an exact count on every request.
- **Rejected:** numbered pages; infinite scroll (hides the footer, harder to test).
- **Spec:** AC-2 updated. Contract: `items.list` gained `nextCursor`.
