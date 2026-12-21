// Contract core: endpoint definitions, error kinds and the typed request
// function. This folder is the only place in the app that knows URLs.
// It imports zod and nothing else.
import { z } from "zod";
import type { Permission } from "./permissions";

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Field errors, the body of a 422 response. Keys are input field names. */
export const FieldErrors = z.object({
  fieldErrors: z.record(z.string(), z.array(z.string())),
});
export type FieldErrors = z.infer<typeof FieldErrors>;

/** One endpoint. `backend` says, in one line, how the server will compute it. */
export interface EndpointDef {
  id: string;
  method: Method;
  /** Express-style path, for example `/api/items/:id`. MSW reads the same string. */
  path: string;
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
  response: z.ZodType;
  permission: Permission | "public";
  backend: string;
}

/** Identity function that keeps the literal types of a definition. */
export function endpoint<const D extends EndpointDef>(def: D): D {
  return def;
}

type Field<D, K extends string, Optional extends boolean> = D extends {
  [P in K]: infer S extends z.ZodType;
}
  ? Optional extends true
    ? { [P in K]?: z.input<S> }
    : { [P in K]: z.input<S> }
  : { [P in K]?: never };

export type CallArgs<D extends EndpointDef> = Field<D, "params", false> &
  Field<D, "query", true> &
  Field<D, "body", false>;

export type ResponseOf<D extends EndpointDef> = z.output<D["response"]>;
export type BodyOf<D extends EndpointDef> = D extends { body: infer S extends z.ZodType }
  ? z.output<S>
  : never;
export type QueryOf<D extends EndpointDef> = D extends { query: infer S extends z.ZodType }
  ? z.output<S>
  : never;

/** The six ways a call can fail. Screens switch on `kind`, never on status codes. */
export type ApiErrorKind =
  | "unauthenticated" // 401: no session
  | "forbidden" // 403: signed in, not allowed
  | "not-found" // 404
  | "unreachable" // network error, timeout, CORS
  | "invalid" // 422: input rejected with field errors
  | "rejected"; // any other non-2xx, including 409 and 5xx

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | undefined;
  readonly fieldErrors: Record<string, string[]>;
  readonly endpointId: string;

  constructor(args: {
    kind: ApiErrorKind;
    endpointId: string;
    status?: number;
    fieldErrors?: Record<string, string[]>;
    message?: string;
  }) {
    super(args.message ?? `${args.endpointId} failed: ${args.kind}`);
    this.name = "ApiError";
    this.kind = args.kind;
    this.endpointId = args.endpointId;
    this.status = args.status;
    this.fieldErrors = args.fieldErrors ?? {};
  }
}

/**
 * Thrown when a response does not match its schema. It is a bug in the server
 * or in the mock, not a state a screen designs for, so it is not an ApiError
 * kind. Its message starts with "contract-violation" so checks can find it.
 */
export class ContractError extends Error {
  constructor(endpointId: string, issues: z.core.$ZodIssue[]) {
    super(`contract-violation ${endpointId}: ${z.prettifyError(new z.ZodError(issues))}`);
    this.name = "ContractError";
  }
}

export function kindForStatus(status: number): ApiErrorKind {
  if (status === 401) return "unauthenticated";
  if (status === 403) return "forbidden";
  if (status === 404) return "not-found";
  if (status === 422) return "invalid";
  return "rejected";
}

export interface Transport {
  /** Prefix for every path. Empty string means same origin. */
  baseUrl: string;
  credentials: RequestCredentials;
}

/** Fills `:name` segments from params. */
export function buildPath(path: string, params: Record<string, unknown> | undefined): string {
  return path.replace(/:([A-Za-z0-9_]+)/g, (_, name: string) => {
    const value = params?.[name];
    if (value === undefined) throw new Error(`Missing path param "${name}" for ${path}`);
    return encodeURIComponent(String(value));
  });
}

function toSearch(query: Record<string, unknown> | undefined): string {
  if (!query) return "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

export async function request<D extends EndpointDef>(
  transport: Transport,
  def: D,
  args: CallArgs<D>,
  signal?: AbortSignal,
): Promise<ResponseOf<D>> {
  const { params, query, body } = args as {
    params?: unknown;
    query?: unknown;
    body?: unknown;
  };
  const parsedParams = def.params ? def.params.parse(params) : undefined;
  const parsedQuery = def.query ? def.query.parse(query ?? {}) : undefined;
  let parsedBody: unknown;
  if (def.body) {
    // Client-side validation fails the same way a server 422 does, so a form
    // shows one kind of field error whichever side caught it.
    const result = def.body.safeParse(body);
    if (!result.success) {
      throw new ApiError({
        kind: "invalid",
        endpointId: def.id,
        fieldErrors: z.flattenError(result.error).fieldErrors as Record<string, string[]>,
      });
    }
    parsedBody = result.data;
  }

  const url =
    transport.baseUrl +
    buildPath(def.path, parsedParams as Record<string, unknown> | undefined) +
    toSearch(parsedQuery as Record<string, unknown> | undefined);

  let response: Response;
  try {
    response = await fetch(url, {
      method: def.method,
      credentials: transport.credentials,
      headers: parsedBody === undefined ? undefined : { "content-type": "application/json" },
      body: parsedBody === undefined ? undefined : JSON.stringify(parsedBody),
      signal,
    });
  } catch (cause) {
    if (signal?.aborted) throw cause;
    throw new ApiError({ kind: "unreachable", endpointId: def.id });
  }

  if (!response.ok) {
    const kind = kindForStatus(response.status);
    let fieldErrors: Record<string, string[]> | undefined;
    if (kind === "invalid") {
      const parsed = FieldErrors.safeParse(await response.json().catch(() => null));
      if (parsed.success) fieldErrors = parsed.data.fieldErrors;
    }
    throw new ApiError({ kind, endpointId: def.id, status: response.status, fieldErrors });
  }

  const json: unknown = response.status === 204 ? null : await response.json();
  const parsed = def.response.safeParse(json);
  if (!parsed.success) {
    const error = new ContractError(def.id, parsed.error.issues);
    console.error(error.message);
    throw error;
  }
  return parsed.data as ResponseOf<D>;
}

/** A group of endpoints, for example `{ list, get, create }`. */
export type EndpointGroup = Record<string, EndpointDef>;
export type Contract = Record<string, EndpointGroup>;

export type Client<C extends Contract> = {
  [G in keyof C]: {
    [E in keyof C[G]]: (
      args: CallArgs<C[G][E]>,
      signal?: AbortSignal,
    ) => Promise<ResponseOf<C[G][E]>>;
  };
};

/** Builds `client.items.list({ query })` style functions from the contract. */
export function createClient<C extends Contract>(contract: C, transport: Transport): Client<C> {
  const client: Record<string, Record<string, unknown>> = {};
  for (const [group, endpoints] of Object.entries(contract)) {
    client[group] = {};
    for (const [name, def] of Object.entries(endpoints)) {
      client[group][name] = (args: CallArgs<EndpointDef>, signal?: AbortSignal) =>
        request(transport, def, args, signal);
    }
  }
  return client as Client<C>;
}
