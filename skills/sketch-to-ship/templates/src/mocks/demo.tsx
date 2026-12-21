// The demo entry. Loaded by a dynamic import behind VITE_DEMO in main.tsx,
// before the app renders, so the product bundle never contains this folder.
import { setupWorker } from "msw/browser";
import { createRoute, type AnyRoute } from "@tanstack/react-router";
import { rootRoute } from "../app/router";
import { createRoot } from "react-dom/client";
import type { Transport } from "../contract";
import { coverage, createHandlers } from "./handlers";
import { demoEffects } from "./effects";
import { labs } from "./labs";
import { DemoToolbar } from "./toolbar";
import { resetDb } from "./db";
import { axes, currentScenario } from "./scenarios";

declare global {
  interface Window {
    /** Read by the checks. Present only in the demo. */
    __demo?: {
      coverage: typeof coverage;
      scenario: typeof currentScenario;
      reset: () => void;
      axes: Record<string, readonly string[]>;
    };
  }
}

export async function startDemo(transport: Transport) {
  const worker = setupWorker(...createHandlers(transport));
  await worker.start({ onUnhandledFrame: "bypass", quiet: true });

  window.__demo = {
    coverage,
    scenario: currentScenario,
    reset: resetDb,
    axes: { data: axes.data.values, net: axes.net.values, as: axes.as.values },
  };

  const host = document.createElement("div");
  host.id = "demo-toolbar";
  document.body.append(host);
  createRoot(host).render(<DemoToolbar />);

  const labsRoutes: AnyRoute[] = labs.map((lab) =>
    createRoute({ getParentRoute: () => rootRoute, path: lab.path, component: lab.component }),
  );
  return { effects: demoEffects, labsRoutes };
}
