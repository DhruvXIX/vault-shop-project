import { describe, expect, it } from "vitest";
import { can, hasMinimumRole, isOwner, minimumRoleFor } from "./roles";

describe("hasMinimumRole", () => {
  it("lets owners do everything", () => {
    expect(hasMinimumRole("OWNER", "OWNER")).toBe(true);
    expect(hasMinimumRole("OWNER", "MANAGER")).toBe(true);
    expect(hasMinimumRole("OWNER", "EMPLOYEE")).toBe(true);
  });

  it("keeps managers out of owner-only areas", () => {
    expect(hasMinimumRole("MANAGER", "OWNER")).toBe(false);
    expect(hasMinimumRole("MANAGER", "MANAGER")).toBe(true);
    expect(hasMinimumRole("MANAGER", "EMPLOYEE")).toBe(true);
  });

  it("keeps employees to employee-level work", () => {
    expect(hasMinimumRole("EMPLOYEE", "OWNER")).toBe(false);
    expect(hasMinimumRole("EMPLOYEE", "MANAGER")).toBe(false);
    expect(hasMinimumRole("EMPLOYEE", "EMPLOYEE")).toBe(true);
  });
});

describe("isOwner", () => {
  it("only accepts OWNER", () => {
    expect(isOwner("OWNER")).toBe(true);
    expect(isOwner("MANAGER")).toBe(false);
    expect(isOwner("EMPLOYEE")).toBe(false);
  });
});

describe("store permissions", () => {
  it("keeps employees out of payouts, settings and staff", () => {
    expect(can("EMPLOYEE", "store:payouts:view")).toBe(false);
    expect(can("EMPLOYEE", "store:settings:manage")).toBe(false);
    expect(can("EMPLOYEE", "store:staff:manage")).toBe(false);
  });

  it("lets employees manage products", () => {
    expect(can("EMPLOYEE", "store:products:manage")).toBe(true);
    expect(can("MANAGER", "store:products:manage")).toBe(true);
    expect(can("OWNER", "store:products:manage")).toBe(true);
  });

  it("keeps managers out of owner-only areas", () => {
    expect(can("MANAGER", "store:payouts:view")).toBe(false);
    expect(can("MANAGER", "store:settings:manage")).toBe(false);
    expect(can("MANAGER", "store:staff:manage")).toBe(false);
  });

  it("gives owners everything", () => {
    expect(can("OWNER", "store:payouts:view")).toBe(true);
    expect(can("OWNER", "store:settings:manage")).toBe(true);
    expect(can("OWNER", "store:staff:manage")).toBe(true);
    expect(can("OWNER", "store:products:manage")).toBe(true);
  });

  it("exposes the minimum role for guards", () => {
    expect(minimumRoleFor("store:payouts:view")).toBe("OWNER");
    expect(minimumRoleFor("store:products:manage")).toBe("EMPLOYEE");
  });
});
