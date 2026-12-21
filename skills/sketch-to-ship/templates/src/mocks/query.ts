// The shared query helper for server-honest handlers. Handlers may filter,
// search, sort and page only over fields the contract declares, using these
// functions. No bespoke joins or cross-resource logic: if a screen needs that,
// the contract needs a new field or endpoint, with a `backend` note.

type Row = { id: string };

/** Exact-match filters. Undefined values are ignored. */
export function filterBy<T extends Row, K extends keyof T>(
  rows: readonly T[],
  declared: readonly K[],
  filters: Partial<Pick<T, K>>,
): T[] {
  return rows.filter((row) =>
    declared.every((field) => filters[field] === undefined || row[field] === filters[field]),
  );
}

/** Case-insensitive substring search over declared text fields. */
export function searchBy<T extends Row, K extends keyof T>(
  rows: readonly T[],
  declared: readonly K[],
  q: string | undefined,
): T[] {
  const needle = q?.trim().toLowerCase();
  if (!needle) return [...rows];
  return rows.filter((row) =>
    declared.some((field) => String(row[field]).toLowerCase().includes(needle)),
  );
}

/** Stable sort on one declared field, with `id` as the tiebreaker, as SQL would. */
export function sortBy<T extends Row, K extends keyof T>(
  rows: readonly T[],
  declared: readonly K[],
  field: K,
  order: "asc" | "desc",
): T[] {
  if (!declared.includes(field)) throw new Error(`sort on undeclared field ${String(field)}`);
  const sign = order === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const left = a[field];
    const right = b[field];
    if (left < right) return -sign;
    if (left > right) return sign;
    return a.id < b.id ? -sign : a.id > b.id ? sign : 0;
  });
}

/** Cursor paging. The cursor is the id of the last row of the previous page. */
export function paginate<T extends Row>(
  rows: readonly T[],
  args: { cursor?: string; limit: number },
): { items: T[]; nextCursor: string | null; total: number } {
  const start = args.cursor ? rows.findIndex((row) => row.id === args.cursor) + 1 : 0;
  const items = rows.slice(start, start + args.limit);
  const last = items.at(-1);
  const nextCursor = last && start + args.limit < rows.length ? last.id : null;
  return { items, nextCursor, total: rows.length };
}
