import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { msw } from "msw/vite";

// `VITE_DEMO=true vite` serves the demo; plain `vite build` is the product.
// The MSW plugin only serves and emits the worker script in demo mode.
const demo = process.env.VITE_DEMO === "true";

export default defineConfig({
  plugins: [react(), ...(demo ? [msw({ mode: "worker-only" })] : [])],
  server: { port: demo ? 5174 : 5173 },
});
