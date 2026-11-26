import type { InvoiceStatus } from "./invoice.js";

export const appRoles = ["JP", "FINANZAS", "PMO", "ADMIN"] as const;
export type AppRole = (typeof appRoles)[number];

export function isAppRole(role: unknown): role is AppRole {
  return typeof role === "string" && appRoles.includes(role as AppRole);
}

export function hasAnyRole(userRoles: readonly AppRole[], requiredRoles: readonly AppRole[]) {
  return userRoles.some((role) => requiredRoles.includes(role));
}

export function canCreateInvoice(userRoles: readonly AppRole[]) {
  return hasAnyRole(userRoles, ["JP", "ADMIN"]);
}

export function canChangeInvoiceStatus(userRoles: readonly AppRole[], targetStatus: InvoiceStatus) {
  if (userRoles.includes("ADMIN")) return true;
  if (targetStatus === "IN_BILLING" || targetStatus === "FINANCE_REJECTED") {
    return userRoles.includes("FINANZAS");
  }
  return userRoles.includes("JP");
}

export function canRegisterFinance(userRoles: readonly AppRole[]) {
  return hasAnyRole(userRoles, ["FINANZAS", "ADMIN"]);
}
