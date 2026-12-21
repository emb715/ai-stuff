// What features may import from the app: the configured API client, the
// effects port and the signed-in user. Nothing else in app/ is reachable
// from features/ (enforced by lint).
import { queryOptions, useQuery } from "@tanstack/react-query";
import { contract, createClient } from "../contract";
import { transport } from "./transport";

export const api = createClient(contract, transport);

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: ({ signal }) => api.me.get({}, signal),
});

export function useMe() {
  return useQuery(meQuery);
}

export { useEffects, type Effects } from "./effects";
