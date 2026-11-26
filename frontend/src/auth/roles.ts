export const appRoles = ["JP", "FINANZAS", "PMO", "ADMIN"] as const;
export type AppRole = (typeof appRoles)[number];

export interface AuthenticatedUser {
  objectId: string;
  name: string | null;
  email: string | null;
  roles: AppRole[];
}

export function isAppRole(value: string): value is AppRole {
  return appRoles.some((role) => role === value);
}

export const roleNames: Record<AppRole, string> = {
  JP: "Jefe de proyecto",
  FINANZAS: "Finanzas",
  PMO: "PMO",
  ADMIN: "Administrador"
};
