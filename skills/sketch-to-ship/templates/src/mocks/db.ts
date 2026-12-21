// The in-memory db: a plain typed store, one per seed. Writes persist to
// sessionStorage, so a reload or hot update keeps the data you just added.
// "Reset data" in the toolbar clears it. Every Playwright test opens a fresh
// browser context, so every test starts on a fresh db.
import { buildSeed, type DbState, type SeedName } from "./seeds";

const PREFIX = "demo.db.";

declare global {
  var __demoDbs: Map<SeedName, DbState> | undefined;
}

const dbs = (globalThis.__demoDbs ??= new Map<SeedName, DbState>());

export function getDb(seed: SeedName): DbState {
  let db = dbs.get(seed);
  if (!db) {
    const stored = sessionStorage.getItem(PREFIX + seed);
    db = stored ? (JSON.parse(stored) as DbState) : buildSeed(seed);
    dbs.set(seed, db);
  }
  return db;
}

/** Call after every write. */
export function saveDb(seed: SeedName): void {
  const db = dbs.get(seed);
  if (db) sessionStorage.setItem(PREFIX + seed, JSON.stringify(db));
}

export function resetDb(): void {
  dbs.clear();
  for (const key of Object.keys(sessionStorage)) {
    if (key.startsWith(PREFIX)) sessionStorage.removeItem(key);
  }
}
