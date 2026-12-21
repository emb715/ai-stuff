import { allEndpoints, type Transport } from "../../contract";
import { registeredEndpointIds } from "../respond";
import { itemHandlers } from "./items";
import { meHandlers } from "./me";

export const createHandlers = (transport: Transport) => [...meHandlers(transport), ...itemHandlers(transport)];

/** Coverage derived from the contract: endpoints with no handler or no backend note. */
export function coverage(): { missingHandler: string[]; missingBackendNote: string[] } {
  const registered = registeredEndpointIds();
  const endpoints = allEndpoints();
  return {
    missingHandler: endpoints.filter((def) => !registered.has(def.id)).map((def) => def.id),
    missingBackendNote: endpoints.filter((def) => def.backend.trim().length < 10).map((def) => def.id),
  };
}
