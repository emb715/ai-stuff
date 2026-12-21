import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { EffectsProvider, type Effects } from "./effects";
import type { createAppRouter } from "./router";

export function App(props: {
  queryClient: QueryClient;
  router: ReturnType<typeof createAppRouter>;
  effects: Effects;
}) {
  return (
    <QueryClientProvider client={props.queryClient}>
      <EffectsProvider effects={props.effects}>
        <RouterProvider router={props.router} />
      </EffectsProvider>
    </QueryClientProvider>
  );
}
