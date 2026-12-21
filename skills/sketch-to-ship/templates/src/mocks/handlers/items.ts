// Server-honest handlers for items. They do only what the contract declares:
// the declared filters, search, sorts, paging and field errors, through the
// shared query helper. No joins, no invented fields.
import { contract, type ExportJob, type Item, type Transport } from "../../contract";
import { clock, progressOf } from "../clock";
import { filterBy, paginate, searchBy, sortBy } from "../query";
import { fieldErrors, handle, notFound } from "../respond";

const EXPORT_DURATION_MS = 8_000;
const reservedNames = new Set(["admin", "reserved", "new"]);

export const itemHandlers = (transport: Transport) => [
  handle(transport, contract.items.list, ({ db, query }) => {
    const filtered = filterBy(db.items, ["status"], { status: query.status });
    const searched = searchBy(filtered, ["name"], query.q);
    const sorted = sortBy(searched, ["createdAt", "name"], query.sort, query.order);
    return paginate(sorted, { cursor: query.cursor, limit: query.limit });
  }),

  handle(transport, contract.items.get, ({ db, params }) => {
    return db.items.find((item) => item.id === params.id) ?? notFound();
  }),

  handle(transport, contract.items.create, ({ db, save, body, user }) => {
    // Field errors are handler rules on input, as the server would apply them.
    if (reservedNames.has(body.name.toLowerCase())) {
      return fieldErrors({ name: ["This name is reserved. Pick another."] });
    }
    if (db.items.some((item) => item.name.toLowerCase() === body.name.toLowerCase())) {
      return fieldErrors({ name: ["An item with this name already exists."] });
    }
    const item: Item = {
      id: `item-${String(db.items.length + 1).padStart(4, "0")}-${Math.floor(clock.now()).toString(36)}`,
      name: body.name,
      source: body.source,
      status: "active",
      ownerName: user?.name ?? "Unknown",
      createdAt: clock.iso(),
    };
    db.items.unshift(item);
    save();
    return item;
  }),

  handle(transport, contract.items.remove, ({ db, save, params }) => {
    const index = db.items.findIndex((item) => item.id === params.id);
    if (index === -1) return notFound();
    db.items.splice(index, 1);
    save();
    return null;
  }),

  handle(transport, contract.exports.create, ({ db, save }) => {
    const job = {
      id: `export-${db.exports.length + 1}`,
      status: "queued" as const,
      progress: 0,
      downloadUrl: null,
      startedAt: clock.now(),
    };
    db.exports.push(job);
    save();
    return toJob(job);
  }),

  handle(transport, contract.exports.get, ({ db, params }) => {
    const job = db.exports.find((item) => item.id === params.id);
    return job ? toJob(job) : notFound();
  }),
];

/** Job state is computed from the clock, so it finishes in the demo. */
function toJob(job: { id: string; startedAt: number }): ExportJob {
  const progress = progressOf(job.startedAt, EXPORT_DURATION_MS);
  return {
    id: job.id,
    progress,
    status: progress === 0 ? "queued" : progress < 1 ? "running" : "done",
    downloadUrl: progress < 1 ? null : `https://files.example.test/exports/${job.id}.csv`,
  };
}
