import { describe, expect, it } from "vitest";
import { getRoleHome } from "./navigation";

describe("getRoleHome", () => {
  it("returns each role's approved landing route", () => {
    expect(getRoleHome("customer")).toBe("/customer");
    expect(getRoleHome("agent")).toBe("/agent");
    expect(getRoleHome("admin")).toBe("/admin");
  });
});
