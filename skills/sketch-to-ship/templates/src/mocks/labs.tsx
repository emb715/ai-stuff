// Labs routes. Registered only from the demo entry (mocks/demo.tsx), so the
// product router, and file-based route generation, never see them.
import type { RouteComponent } from "@tanstack/react-router";
import { ItemsBoardLab } from "../labs/items-board/ItemsBoardLab";

export const labs: { path: `/labs/${string}`; component: RouteComponent }[] = [
  { path: "/labs/items-board", component: ItemsBoardLab },
];
