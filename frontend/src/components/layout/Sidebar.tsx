import {
  Activity, BriefcaseBusiness, CircleDollarSign,
  FileText, LayoutDashboard, Settings2, Users, X
} from "lucide-react";
import type { AppPage } from "../../types/navigation";
import type { Metrics } from "../../api";
import type { AuthenticatedUser } from "../../auth/roles";
import { roleNames } from "../../auth/roles";
import { NavItem } from "../common";
import { ROUTE_MAP } from "../../routes/routes";

interface SidebarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  metrics: Metrics | null;
  currentUser: AuthenticatedUser;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  currentPage,
  onNavigate,
  metrics,
  currentUser,
  mobileOpen,
  onCloseMobile
}: SidebarProps) {
  const isAdmin = currentUser.roles.includes("ADMIN");
  const displayName = currentUser.name || currentUser.email || "Usuario";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const roleLabel = currentUser.roles.map((role) => roleNames[role]).join(", ");

  const handleNav = (page: AppPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <button
          aria-label="Cerrar menú"
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col bg-invoice-dark text-white transition-transform lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-6">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-invoice-500 text-sm font-bold tracking-tight">
            A+
          </div>
          <div>
            <div className="text-[13px] font-semibold tracking-wide">invoice+</div>
            <div className="mt-0.5 text-[10px] tracking-[0.18em] text-slate-400">
              GESTIÓN FINANCIERA
            </div>
          </div>
          <button onClick={onCloseMobile} className="ml-auto lg:hidden">
            <X size={18} />
          </button>
        </div>

        <div className="px-4 pt-7">
          <div className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Espacio de trabajo
          </div>
          <nav className="space-y-1">
            <NavItem
              icon={<LayoutDashboard size={17} />}
              label="Resumen"
              href={ROUTE_MAP.DASHBOARD.path}
              active={currentPage === "DASHBOARD"}
              onClick={() => handleNav("DASHBOARD")}
            />
            <NavItem
              icon={<FileText size={17} />}
              label="Expedientes"
              href={ROUTE_MAP.INVOICES.path}
              count={metrics?.active}
              active={currentPage === "INVOICES"}
              onClick={() => handleNav("INVOICES")}
            />
            <NavItem
              icon={<CircleDollarSign size={17} />}
              label="Bandeja de Finanzas"
              href={ROUTE_MAP.FINANCE.path}
              count={metrics?.finance_queue}
              active={currentPage === "FINANCE"}
              onClick={() => handleNav("FINANCE")}
            />
            <NavItem
              icon={<BriefcaseBusiness size={17} />}
              label="Proyectos"
              href={ROUTE_MAP.PROJECTS.path}
              active={currentPage === "PROJECTS"}
              onClick={() => handleNav("PROJECTS")}
            />
            <NavItem
              icon={<Users size={17} />}
              label="Clientes"
              href={ROUTE_MAP.CLIENTS.path}
              active={currentPage === "CLIENTS"}
              onClick={() => handleNav("CLIENTS")}
            />
            <NavItem
              icon={<Activity size={17} />}
              label="Informes y Reportes"
              href={ROUTE_MAP.REPORTS.path}
              active={currentPage === "REPORTS"}
              onClick={() => handleNav("REPORTS")}
            />
          </nav>

          <div className="mb-3 mt-9 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Administración
          </div>
          <NavItem
            icon={<Settings2 size={17} />}
            label="Configuración"
            href={ROUTE_MAP.SETTINGS.path}
            active={currentPage === "SETTINGS"}
            onClick={() => handleNav("SETTINGS")}
          />
          {isAdmin && (
            <NavItem
              icon={<Users size={17} />}
              label="Usuarios y Accesos"
              href={ROUTE_MAP.USERS.path}
              active={currentPage === "USERS"}
              onClick={() => handleNav("USERS")}
            />
          )}
        </div>

        <div className="mt-auto border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/[0.06] p-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-invoice-100 text-xs font-semibold text-invoice-900">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-medium">{displayName}</div>
              <div className="mt-0.5 text-[11px] text-slate-400">{roleLabel}</div>
            </div>
          </div>
          <div className="px-3 pt-3 text-[10px] text-slate-500">
            SGTF <span className="float-right">v0.2.0</span>
          </div>
        </div>
      </aside>
    </>
  );
}
