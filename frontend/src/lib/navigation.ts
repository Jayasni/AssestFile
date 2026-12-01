import type { Role } from "../types";

export function getRoleHome(role: Role): string {
  if (role === "agent") return "/agent";
  if (role === "admin") return "/admin";
  return "/customer";
}
