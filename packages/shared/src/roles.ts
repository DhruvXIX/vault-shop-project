export type StoreRole = "OWNER" | "MANAGER" | "EMPLOYEE";

const ROLE_RANK: Record<StoreRole, number> = { OWNER: 3, MANAGER: 2, EMPLOYEE: 1 };

/** True when `role` is at least as privileged as `minimum`. */
export function hasMinimumRole(role: StoreRole, minimum: StoreRole) {
  return ROLE_RANK[role] >= ROLE_RANK[minimum];
}

export function isOwner(role: StoreRole) {
  return role === "OWNER";
}

export type StorePermission =
  | "store:settings:manage"
  | "store:staff:manage"
  | "store:payouts:view"
  | "store:products:manage";

const PERMISSION_MIN_ROLE: Record<StorePermission, StoreRole> = {
  "store:settings:manage": "OWNER",
  "store:staff:manage": "OWNER",
  "store:payouts:view": "OWNER",
  "store:products:manage": "EMPLOYEE",
};

/** Single source of truth for what a store role may do. */
export function can(role: StoreRole, permission: StorePermission) {
  return hasMinimumRole(role, PERMISSION_MIN_ROLE[permission]);
}

export function minimumRoleFor(permission: StorePermission): StoreRole {
  return PERMISSION_MIN_ROLE[permission];
}
