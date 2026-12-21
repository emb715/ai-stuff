// Transport config. The app layer is the only place that reads env.
import { QueryClient } from "@tanstack/react-query";
import { ApiError, type Transport } from "../contract";

export const transport: Transport = {
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? "",
  credentials: "include",
};

// Errors a retry cannot fix. Retrying them only delays the state the
// person needs to see.
const finalKinds = new Set(["unauthenticated", "forbidden", "not-found", "invalid"]);

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) =>
          !(error instanceof ApiError && finalKinds.has(error.kind)) && failureCount < 2,
      },
      mutations: { retry: false },
    },
  });
}

declare module "@tanstack/react-query" {
  interface Register {
    defaultError: ApiError;
  }
}
