// Turns a contract endpoint plus a resolver into an MSW handler. The wrapper
// does everything a real server does around the resolver, the same way for
// every endpoint: persona and permission checks, input validation with the
// contract's schemas, network scenarios, realistic latency, and response
// validation. Resolvers only read and write the db.
import { delay, http, HttpResponse, type HttpHandler } from "msw";
import { z } from "zod";
import {
  can,
  type BodyOf,
  type EndpointDef,
  type Me,
  type QueryOf,
  type ResponseOf,
  type Transport,
} from "../contract";
import { getDb, saveDb } from "./db";
import { scenarioFor, type ScenarioValue } from "./scenarios";
import { personaUsers, type DbState } from "./seeds";

export type ResolverContext<D extends EndpointDef> = {
  db: DbState;
  /** Call after changing the db. */
  save: () => void;
  params: Record<string, string>;
  query: QueryOf<D>;
  body: BodyOf<D>;
  user: Me | null;
  scenario: ScenarioValue;
};

export type Resolver<D extends EndpointDef> = (
  ctx: ResolverContext<D>,
) => ResponseOf<D> | HttpResponse<any> | Promise<ResponseOf<D> | HttpResponse<any>>;

/** A resolver can return this to send the contract's 422 shape. */
export function fieldErrors(errors: Record<string, string[]>) {
  return HttpResponse.json({ fieldErrors: errors }, { status: 422 });
}

export function notFound() {
  return new HttpResponse(null, { status: 404 });
}

const registered = new Set<string>();
export const registeredEndpointIds = (): ReadonlySet<string> => registered;

const latency = () => 150 + Math.floor(Math.random() * 450);

export function handle<D extends EndpointDef>(transport: Transport, def: D, resolver: Resolver<D>): HttpHandler {
  registered.add(def.id);
  const method = def.method.toLowerCase() as Lowercase<D["method"]>;
  const isWrite = def.method !== "GET";

  return http[method](transport.baseUrl + def.path, async ({ request, params }) => {
    const scenario = scenarioFor(def.id);

    switch (scenario.net) {
      case "loading":
        await delay("infinite");
        break;
      case "unreachable":
        return HttpResponse.error();
      case "5xx":
        await delay(latency());
        return new HttpResponse(null, { status: 500 });
      case "not-found":
        await delay(latency());
        return notFound();
      default:
        await delay(scenario.net === "slow" ? 3000 : latency());
    }

    const user = scenario.as === "signed-out" ? null : personaUsers[scenario.as];
    if (def.permission !== "public" && !user) return new HttpResponse(null, { status: 401 });
    if (!can(user?.role ?? null, def.permission)) return new HttpResponse(null, { status: 403 });

    const url = new URL(request.url);
    const query = def.query ? def.query.safeParse(Object.fromEntries(url.searchParams)) : undefined;
    if (query && !query.success) return fieldErrors(z.flattenError(query.error).fieldErrors as Record<string, string[]>);
    let body: unknown;
    if (def.body) {
      const parsed = def.body.safeParse(await request.json().catch(() => undefined));
      if (!parsed.success) return fieldErrors(z.flattenError(parsed.error).fieldErrors as Record<string, string[]>);
      body = parsed.data;
    }

    if (isWrite && scenario.net === "write-fails") return new HttpResponse(null, { status: 500 });

    const db = getDb(scenario.data);
    const result = await resolver({
      db,
      save: () => saveDb(scenario.data),
      params: params as Record<string, string>,
      query: query?.data as QueryOf<D>,
      body: body as BodyOf<D>,
      user,
      scenario,
    });
    if (result instanceof Response) return result;

    const checked = def.response.safeParse(result);
    if (!checked.success) {
      console.error(`contract-violation ${def.id} (mock): ${z.prettifyError(checked.error)}`);
      return new HttpResponse(null, { status: 500 });
    }
    return result === null ? new HttpResponse(null, { status: 204 }) : HttpResponse.json(result as never);
  });
}
