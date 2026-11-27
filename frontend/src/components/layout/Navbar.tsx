import { CalendarDays, ChevronDown, Menu } from "lucide-react";
import type { AppPage } from "../../types/navigation";
import type { AuthenticatedUser } from "../../auth/roles";
import { NotificationDropdown } from "./NotificationDropdown";

interface NavbarProps {
  currentPage: AppPage;
  subpageTitle?: string;
  currentUser: AuthenticatedUser;
  onOpenMobile: () => void;
  onLogout: () => Promise<void>;
  onOpenInvoiceById?: (invoiceId: string) => void;
}

const pageTitles: Record<AppPage, string> = {
  DASHBOARD: "Resumen",
  INVOICES: "Expedientes",
  FINANCE: "Bandeja de Finanzas",
  PROJECTS: "Proyectos",
  CLIENTS: "Clientes",
  REPORTS: "Informes y Reportes",
  USERS: "Usuarios y Accesos",
  SETTINGS: "Configuración"
};

export function Navbar({
  currentPage,
  subpageTitle,
  currentUser,
  onOpenMobile,
  onLogout,
  onOpenInvoiceById
}: NavbarProps) {
  const displayName = currentUser.name || currentUser.email || "Usuario";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const formattedDate = new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(new Date());

  return (
    <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-md md:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobile}
          aria-label="Abrir menú"
          className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={19} />
        </button>
        <div className="hidden text-xs text-slate-400 sm:block">
          SGTF <span className="mx-2 text-slate-300">/</span>{" "}
          <span className="font-medium text-slate-700">{pageTitles[currentPage]}</span>
          {subpageTitle && (
            <>
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-semibold text-invoice-600">{subpageTitle}</span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <div className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-500 md:flex">
          <CalendarDays size={14} />
          <span>{formattedDate}</span>
        </div>

        <NotificationDropdown onOpenInvoiceById={onOpenInvoiceById} />

        <div className="hidden h-8 w-px bg-slate-200 sm:block" />

        <button
          onClick={() => void onLogout()}
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
          className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100"
        >
          <div className="grid h-8 w-8 place-items-center rounded-full bg-invoice-50 text-[11px] font-semibold text-invoice-700">
            {initials}
          </div>
          <span className="hidden text-xs font-medium text-slate-600 sm:inline">{displayName}</span>
          <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
        </button>
      </div>
    </header>
  );
}
