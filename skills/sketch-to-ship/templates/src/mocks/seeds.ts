// Data seeds. Deterministic (seeded random, fixed clock) and validated against
// the contract's schemas at load, so a schema change breaks seeds loudly.
// Text is real-world long on purpose: full SHAs, commit ranges, deep paths,
// long names. Layout bugs show up here before they show up in production.
import { z } from "zod";
import { Item, type ExportJob, type Me } from "../contract";
import { CLOCK_START } from "./clock";
import { createRandom, type Random } from "./random";

export type ExportJobRecord = ExportJob & { startedAt: number };
export type DbState = { items: Item[]; exports: ExportJobRecord[] };

const firstNames = ["Ana", "Bartholomew", "Chiamaka", "Dmitri", "Esperanza", "Fionnuala", "Guðrún", "Hiroshi"];
const lastNames = ["Okonkwo-Fitzgerald", "Lee", "Vasquez de la Fuente", "Nakamura", "Abernathy-Smythe", "Ng"];
const repos = ["platform-web", "billing-service", "infrastructure-terraform-modules", "mobile"];

function longPath(random: Random): string {
  const depth = random.int(3, 9);
  const parts = Array.from({ length: depth }, () =>
    random.pick(["src", "packages", "internal", "components", "very-long-directory-name-for-testing", "v2", "generated"]),
  );
  return `${parts.join("/")}/${random.pick(["index.ts", "ConfigurationLoaderFactory.tsx", "README.md"])}`;
}

function source(random: Random): string {
  const repo = random.pick(repos);
  switch (random.int(0, 3)) {
    case 0:
      return `${repo}@${random.hex(40)}`;
    case 1:
      return `${repo} ${random.hex(12)}..${random.hex(12)}`;
    case 2:
      return `${repo}:${longPath(random)}`;
    default:
      return `session ${random.hex(8)}-${random.hex(4)}-${random.hex(4)}-${random.hex(4)}-${random.hex(12)}`;
  }
}

function makeItems(count: number, seed: number): Item[] {
  const random = createRandom(seed);
  return Array.from({ length: count }, (_, index) => ({
    id: `item-${String(index + 1).padStart(4, "0")}`,
    name:
      index % 7 === 3
        ? `Quarterly reconciliation of cross-region replication lag for ${random.pick(repos)} (draft ${index})`
        : `${random.pick(["Nightly", "Release", "Audit", "Import"])} ${random.pick(repos)} ${index + 1}`,
    status: random.pick(["active", "active", "paused", "archived"] as const),
    source: source(random),
    ownerName: `${random.pick(firstNames)} ${random.pick(lastNames)}`,
    createdAt: new Date(CLOCK_START - index * 3_600_000).toISOString(),
  }));
}

/** Every field at its longest. A named feature seed for layout work. */
function longTextItems(): Item[] {
  return makeItems(12, 7).map((item) => ({
    ...item,
    name: `${"Extraordinarily long item name that keeps going ".repeat(2)}`.slice(0, 120),
    ownerName: "Maximiliana Alexandrina Featherstonehaugh-Cholmondeley",
  }));
}

export const seeds = {
  default: () => ({ items: makeItems(40, 1), exports: [] }),
  empty: () => ({ items: [], exports: [] }),
  large: () => ({ items: makeItems(500, 2), exports: [] }),
  "long-text": () => ({ items: longTextItems(), exports: [] }),
} satisfies Record<string, () => DbState>;

export type SeedName = keyof typeof seeds;
export const seedNames = Object.keys(seeds) as SeedName[];

/** Who each persona is when signed in. */
export const personaUsers: Record<Me["role"], Me> = {
  viewer: { id: "user-viewer", name: "Vera Viewer", email: "viewer@example.test", role: "viewer" },
  member: { id: "user-member", name: "Mateo Member-Oyelaran", email: "member@example.test", role: "member" },
  admin: { id: "user-admin", name: "Adaeze Admin", email: "admin@example.test", role: "admin" },
};

const SeedSchema = z.object({ items: z.array(Item) });

export function buildSeed(name: SeedName): DbState {
  const state = seeds[name]();
  const result = SeedSchema.safeParse(state);
  if (!result.success) {
    throw new Error(`Seed "${name}" does not match the contract:\n${z.prettifyError(result.error)}`);
  }
  return state;
}
