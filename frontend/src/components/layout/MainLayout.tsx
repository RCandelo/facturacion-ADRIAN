import { useState, type ReactNode } from "react";
import type { AppPage } from "../../types/navigation";
import type { Metrics } from "../../api";
import type { AuthenticatedUser } from "../../auth/roles";
import { Sidebar } from "./Sidebar";
import { Navbar } from "./Navbar";

interface MainLayoutProps {
  currentPage: AppPage;
  subpageTitle?: string;
  onNavigate: (page: AppPage) => void;
  metrics: Metrics | null;
  currentUser: AuthenticatedUser;
  onLogout: () => Promise<void>;
  onOpenInvoiceById?: (invoiceId: string) => void;
  children: ReactNode;
}

export function MainLayout({
  currentPage,
  subpageTitle,
  onNavigate,
  metrics,
  currentUser,
  onLogout,
  onOpenInvoiceById,
  children
}: MainLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        currentPage={currentPage}
        onNavigate={onNavigate}
        metrics={metrics}
        currentUser={currentUser}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="min-h-screen lg:pl-[248px]">
        <Navbar
          currentPage={currentPage}
          subpageTitle={subpageTitle}
          currentUser={currentUser}
          onOpenMobile={() => setMobileOpen(true)}
          onLogout={onLogout}
          onOpenInvoiceById={onOpenInvoiceById}
        />

        <main className="mx-auto max-w-[1440px] px-5 py-7 md:px-8 md:py-9">
          {children}

          <footer className="mt-14 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/60 py-6 text-[10px] text-slate-400">
            <span>
              © {new Date().getFullYear()} invoice+ · Sistema de Gestión y Trazabilidad de Facturación (SGTF)
            </span>
            <span>Plataforma modular de control financiero</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
