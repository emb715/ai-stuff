import { z } from "zod";
import { endpoint } from "./http";

// ---- Schemas -------------------------------------------------------------

export const ItemStatus = z.enum(["active", "paused", "archived"]);
export type ItemStatus = z.infer<typeof ItemStatus>;

export const Item = z.object({
  id: z.string(),
  name: z.string().min(1).max(120),
  status: ItemStatus,
  /** Free text that can be long: paths, SHAs, commit ranges. */
  source: z.string(),
  ownerName: z.string(),
  createdAt: z.iso.datetime(),
});
export type Item = z.infer<typeof Item>;

/** Declared filters, sorts and paging. Handlers may only do what is listed here. */
export const itemListSortFields = ["createdAt", "name"] as const;
export const ItemListQuery = z.object({
  q: z.string().max(100).optional(),
  status: ItemStatus.optional(),
  sort: z.enum(itemListSortFields).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export type ItemListQuery = z.input<typeof ItemListQuery>;

export const ItemPage = z.object({
  items: z.array(Item),
  nextCursor: z.string().nullable(),
  total: z.number().int().nonnegative(),
});
export type ItemPage = z.infer<typeof ItemPage>;

export const CreateItem = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  source: z.string().trim().min(1, "Source is required"),
});
export type CreateItem = z.infer<typeof CreateItem>;

export const ItemParams = z.object({ id: z.string() });

export const ExportJob = z.object({
  id: z.string(),
  status: z.enum(["queued", "running", "done", "failed"]),
  progress: z.number().min(0).max(1),
  downloadUrl: z.string().nullable(),
});
export type ExportJob = z.infer<typeof ExportJob>;

// ---- Endpoints -----------------------------------------------------------

export const items = {
  list: endpoint({
    id: "items.list",
    method: "GET",
    path: "/api/items",
    query: ItemListQuery,
    response: ItemPage,
    permission: "items:read",
    backend:
      "SQL on items with an index on (org_id, status, created_at); q is a trigram index on name; cursor on (created_at, id); total from a capped count.",
  }),
  get: endpoint({
    id: "items.get",
    method: "GET",
    path: "/api/items/:id",
    params: ItemParams,
    response: Item,
    permission: "items:read",
    backend: "Primary key lookup scoped by org_id.",
  }),
  create: endpoint({
    id: "items.create",
    method: "POST",
    path: "/api/items",
    body: CreateItem,
    response: Item,
    permission: "items:write",
    backend: "Insert into items; unique index on (org_id, lower(name)) gives the 422 on duplicates.",
  }),
  remove: endpoint({
    id: "items.remove",
    method: "DELETE",
    path: "/api/items/:id",
    params: ItemParams,
    response: z.null(),
    permission: "items:delete",
    backend: "Soft delete: set deleted_at; list queries filter deleted_at is null.",
  }),
};

export const exportJobs = {
  create: endpoint({
    id: "exports.create",
    method: "POST",
    path: "/api/items/exports",
    response: ExportJob,
    permission: "items:export",
    backend: "Insert a job row and enqueue a worker; the worker writes a CSV to object storage.",
  }),
  get: endpoint({
    id: "exports.get",
    method: "GET",
    path: "/api/items/exports/:id",
    params: ItemParams,
    response: ExportJob,
    permission: "items:export",
    backend: "Job row lookup; downloadUrl is a signed URL valid for 10 minutes.",
  }),
};
