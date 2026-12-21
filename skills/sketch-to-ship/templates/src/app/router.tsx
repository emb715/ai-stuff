// Code-based routes. With file-based routing, keep the routes directory
// free of labs: labs routes are added only by the demo entry (see mocks/labs.tsx).
import type { QueryClient } from "@tanstack/react-query";
import {
  Link,
  Outlet,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  redirect,
  type AnyRoute,
} from "@tanstack/react-router";
import { z } from "zod";
import { Button, Skeleton, Toaster } from "../design-system";
import { ItemStatus } from "../contract";
import { ItemsListScreen } from "../features/items/ItemsListScreen";
import { ItemDetailScreen } from "../features/items/ItemDetailScreen";
import { useEffects } from "./effects";
import { useMe } from "./ports";

function Layout() {
  const me = useMe();
  const effects = useEffects();
  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/items">Items</Link>
        <span className="app-header__user">
          {me.isPending ? (
            <Skeleton width="sm" />
          ) : me.data ? (
            me.data.name
          ) : (
            <Button onClick={() => effects.redirect("/auth/sign-in", "Sign in with your identity provider")}>
              Sign in
            </Button>
          )}
        </span>
      </header>
      <main>
        <Outlet />
      </main>
      <Toaster />
    </div>
  );
}

export const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Layout,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/items" });
  },
});

export const ItemsSearch = z.object({
  q: z.string().optional(),
  status: ItemStatus.optional(),
});

const itemsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/items",
  validateSearch: ItemsSearch,
  component: ItemsListScreen,
});

const itemRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/items/$itemId",
  component: ItemDetailScreen,
});

const productTree = rootRoute.addChildren([indexRoute, itemsRoute, itemRoute]);

/** `extraRoutes` is only ever passed by the demo entry (labs). */
export function createAppRouter(queryClient: QueryClient, extraRoutes: readonly AnyRoute[] = []) {
  const routeTree = extraRoutes.length
    ? (rootRoute.addChildren([indexRoute, itemsRoute, itemRoute, ...extraRoutes]) as unknown as typeof productTree)
    : productTree;
  return createRouter({ routeTree, context: { queryClient }, defaultPreload: "intent" });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
