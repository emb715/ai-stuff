import { z } from "zod";
import { endpoint } from "./http";
import { roles } from "./permissions";

export const Me = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(roles),
});
export type Me = z.infer<typeof Me>;

export const me = {
  get: endpoint({
    id: "me.get",
    method: "GET",
    path: "/api/me",
    response: Me,
    permission: "public",
    backend: "Session cookie lookup, then one row from users joined to memberships by (user_id, org_id).",
  }),
};
