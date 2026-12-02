
import type { Role } from "../types";

const VALID_ROLES: ReadonlySet<Role> = new Set([
  "customer",
  "agent",
  "admin",
]);

export function isKnownRole(role: unknown): role is Role {
  return typeof role === "string" && VALID_ROLES.has(role as Role);
}

export function getRoleHome(role: unknown): string {
  if (!isKnownRole(role)) {
    return "/login";
  }

  if (role === "admin") return "/admin";
  if (role === "agent") return "/agent";
  if (role === "customer") return "/customer";

  return "/login";
}
