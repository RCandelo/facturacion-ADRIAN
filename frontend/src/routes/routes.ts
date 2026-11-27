import type { AppPage } from "../types/navigation";

export interface ParsedRoute {
  page: AppPage;
  subpage?: string;
  id?: string;
  filter?: string;
}

export const ROUTE_MAP: Record<AppPage, { path: string; label: string; subfolder: string }> = {
  DASHBOARD: { path: "/dashboard", label: "Resumen", subfolder: "dashboard" },
  INVOICES: { path: "/expedientes", label: "Expedientes", subfolder: "expedientes" },
  FINANCE: { path: "/finanzas", label: "Bandeja de Finanzas", subfolder: "finanzas" },
  PROJECTS: { path: "/proyectos", label: "Proyectos", subfolder: "proyectos" },
  CLIENTS: { path: "/clientes", label: "Clientes", subfolder: "clientes" },
  REPORTS: { path: "/reportes", label: "Informes y Reportes", subfolder: "reportes" },
  USERS: { path: "/usuarios", label: "Usuarios y Accesos", subfolder: "usuarios" },
  SETTINGS: { path: "/configuracion", label: "Configuración", subfolder: "configuracion" }
};

export function parsePath(pathname: string): ParsedRoute {
  const clean = pathname.replace(/^\/+|\/+$/g, "");
  if (!clean || clean === "dashboard") {
    return { page: "DASHBOARD" };
  }

  const segments = clean.split("/");
  const [section, sub, maybeId] = segments;

  switch (section) {
    case "expedientes": {
      if (sub === "detalle" && maybeId) {
        return { page: "INVOICES", subpage: "Detalle", id: maybeId };
      }
      if (sub && sub !== "todos") {
        return { page: "INVOICES", subpage: sub, filter: sub.toUpperCase() };
      }
      return { page: "INVOICES" };
    }
    case "finanzas": {
      return { page: "FINANCE", subpage: sub || "bandeja" };
    }
    case "proyectos": {
      return { page: "PROJECTS", id: sub };
    }
    case "clientes": {
      return { page: "CLIENTS", id: sub };
    }
    case "reportes": {
      return { page: "REPORTS", subpage: sub || "general" };
    }
    case "usuarios": {
      return { page: "USERS", subpage: sub || "lista" };
    }
    case "configuracion": {
      return { page: "SETTINGS", subpage: sub || "general" };
    }
    default:
      return { page: "DASHBOARD" };
  }
}

export function buildUrl(page: AppPage, options?: { subpage?: string; id?: string; filter?: string }): string {
  const base = ROUTE_MAP[page]?.path || "/dashboard";
  if (page === "INVOICES") {
    if (options?.id) return `/expedientes/detalle/${options.id}`;
    if (options?.filter && options.filter !== "ALL") return `/expedientes/${options.filter.toLowerCase()}`;
    return "/expedientes";
  }
  if (page === "FINANCE" && options?.subpage) {
    return `/finanzas/${options.subpage}`;
  }
  if (page === "REPORTS" && options?.subpage) {
    return `/reportes/${options.subpage}`;
  }
  if (options?.subpage) {
    return `${base}/${options.subpage}`;
  }
  return base;
}
