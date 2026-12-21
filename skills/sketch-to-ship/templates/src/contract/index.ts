// The contract registry. Every endpoint the app calls is listed here.
//
// CONTRACT-STATUS: draft
// Change the line above to `CONTRACT-STATUS: frozen <date>` at the gate.
// Any later change to a schema or endpoint reopens the gate.

import { me } from "./me";
import { items, exportJobs } from "./items";
import type { EndpointDef } from "./http";

export const contract = { me, items, exports: exportJobs };
export type AppContract = typeof contract;

export const contractStatus: "draft" | "frozen" = "draft";

/** Flat list, used by the coverage check and by the mock layer. */
export function allEndpoints(): EndpointDef[] {
  return Object.values(contract).flatMap((group) => Object.values(group));
}

export * from "./http";
export * from "./permissions";
export * from "./me";
export * from "./items";
