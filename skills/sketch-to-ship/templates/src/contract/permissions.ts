// Who may do what. The server enforces these rules; mock handlers enforce the
// same table for the signed-in persona, so permission states are designed
// before the backend exists. Rename the roles to match your product.

export const roles = ["viewer", "member", "admin"] as const;
export type Role = (typeof roles)[number];

export const permissions = {
  "items:read": ["viewer", "member", "admin"],
  "items:write": ["member", "admin"],
  "items:delete": ["admin"],
  "items:export": ["member", "admin"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof permissions;

export function can(role: Role | null, permission: Permission | "public"): boolean {
  if (permission === "public") return true;
  if (role === null) return false;
  return (permissions[permission] as readonly Role[]).includes(role);
}
