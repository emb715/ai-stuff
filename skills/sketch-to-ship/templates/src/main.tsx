// One entry for demo and product. With VITE_DEMO unset, Vite replaces the
// condition with `false` and drops the dynamic import, so no mock code ships.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import type { AnyRoute } from "@tanstack/react-router";
import { App } from "./app/App";
import { browserEffects, type Effects } from "./app/effects";
import { createAppRouter } from "./app/router";
import { createQueryClient, transport } from "./app/transport";

async function boot() {
  let effects: Effects = browserEffects;
  let extraRoutes: AnyRoute[] = [];

  if (import.meta.env.VITE_DEMO === "true") {
    const { startDemo } = await import("./mocks/demo");
    const demo = await startDemo(transport);
    effects = demo.effects;
    extraRoutes = demo.labsRoutes;
  }

  const queryClient = createQueryClient();
  const router = createAppRouter(queryClient, extraRoutes);
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App queryClient={queryClient} router={router} effects={effects} />
    </StrictMode>,
  );
}

void boot();
