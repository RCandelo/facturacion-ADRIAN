import { useCallback, useEffect, useMemo, useState } from "react";
import { CircleAlert } from "lucide-react";
import { api, type Invoice, type InvoiceStatus, type Metrics } from "./api";
import type { AuthenticatedUser } from "./auth/roles";
import type { AppPage } from "./types/navigation";
import { MainLayout } from "./components/layout/MainLayout";
import { DashboardPage } from "./pages/DashboardPage";
import { InvoicesPage } from "./pages/InvoicesPage";
import { FinancePage } from "./pages/FinancePage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { ClientsPage } from "./pages/ClientsPage";
import { ReportsPage } from "./pages/ReportsPage";
import { UsersPage } from "./pages/UsersPage";
import { SettingsPage } from "./pages/SettingsPage";
import { CreateInvoiceModal, InvoiceDetail } from "./features/invoices/InvoiceDialogs";
import type { InvoiceFilter } from "./features/invoices/InvoiceTable";
import { parsePath, buildUrl } from "./routes/routes";

function App({ currentUser, onLogout }: { currentUser: AuthenticatedUser; onLogout: () => Promise<void> }) {
  const initialRoute = useMemo(() => parsePath(window.location.pathname), []);
  const [currentPage, setCurrentPage] = useState<AppPage>(initialRoute.page);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<InvoiceFilter>((initialRoute.filter as InvoiceFilter) || "ALL");
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const canCreate = currentUser.roles.includes("JP") || currentUser.roles.includes("ADMIN");
  const isAdmin = currentUser.roles.includes("ADMIN");

  const loadData = useCallback(async () => {
    setError("");
    try {
      const [nextInvoices, nextMetrics] = await Promise.all([
        api.getInvoices(search),
        api.getMetrics()
      ]);
      setInvoices(nextInvoices);
      setMetrics(nextMetrics);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "No se pudo cargar la información.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadData(), 250);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  // Sincronización inicial y navegación por historial (Botones Atrás / Adelante del navegador)
  useEffect(() => {
    if (initialRoute.id) {
      void openInvoiceById(initialRoute.id);
    }

    const onPopState = () => {
      const parsed = parsePath(window.location.pathname);
      setCurrentPage(parsed.page);
      if (parsed.filter) {
        setActiveFilter(parsed.filter as InvoiceFilter);
      }
      if (parsed.id) {
        void openInvoiceById(parsed.id);
      } else {
        setSelected(null);
      }
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const filteredInvoices = useMemo(
    () =>
      activeFilter === "ALL"
        ? invoices
        : activeFilter === "FINANCE"
          ? invoices.filter((invoice) => invoice.status === "SENT_TO_FINANCE" || invoice.status === "IN_BILLING")
          : invoices.filter((invoice) => invoice.status === activeFilter),
    [activeFilter, invoices]
  );

  const closeSelectedInvoice = () => {
    setSelected(null);
    const targetUrl = buildUrl(currentPage, { filter: activeFilter });
    if (window.location.pathname !== targetUrl) {
      window.history.pushState({}, "", targetUrl);
    }
  };

  async function changeStatus(invoice: Invoice, targetStatus: InvoiceStatus, reason?: string) {
    try {
      await api.transition(invoice.id, targetStatus, reason);
      closeSelectedInvoice();
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "No se pudo actualizar el expediente.");
    }
  }

  async function openInvoice(invoice: Invoice) {
    setSelected(invoice);
    const targetUrl = buildUrl("INVOICES", { id: invoice.id });
    if (window.location.pathname !== targetUrl) {
      window.history.pushState({}, "", targetUrl);
    }
    try {
      setSelected(await api.getInvoice(invoice.id));
    } catch (detailError) {
      setError(detailError instanceof Error ? detailError.message : "No se pudo cargar el detalle del expediente.");
    }
  }

  async function openInvoiceById(id: string) {
    try {
      const inv = await api.getInvoice(id);
      setSelected(inv);
      const targetUrl = buildUrl("INVOICES", { id });
      if (window.location.pathname !== targetUrl) {
        window.history.pushState({}, "", targetUrl);
      }
    } catch (detailError) {
      setError(detailError instanceof Error ? detailError.message : "No se pudo cargar el detalle del expediente.");
    }
  }

  const navigateTo = (page: AppPage, filter?: string, subpage?: string) => {
    if (page === "INVOICES" && filter) {
      setActiveFilter(filter as InvoiceFilter);
    }
    setCurrentPage(page);
    setSelected(null);
    const targetUrl = buildUrl(page, { filter, subpage });
    if (window.location.pathname !== targetUrl) {
      window.history.pushState({}, "", targetUrl);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navigateToInvoicesWithSearch = (searchQuery: string) => {
    setSearch(searchQuery);
    setActiveFilter("ALL");
    setCurrentPage("INVOICES");
    setSelected(null);
    window.history.pushState({}, "", "/expedientes");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <MainLayout
      currentPage={currentPage}
      subpageTitle={selected ? (selected.code || "Detalle") : undefined}
      onNavigate={navigateTo}
      metrics={metrics}
      currentUser={currentUser}
      onLogout={onLogout}
      onOpenInvoiceById={(id) => void openInvoiceById(id)}
    >
      {error && (
        <div role="alert" className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <span className="flex items-center gap-2"><CircleAlert size={16} />{error}</span>
          <button onClick={() => { setRefreshing(true); void loadData(); }} className="shrink-0 font-medium underline">Reintentar</button>
        </div>
      )}

      {currentPage === "DASHBOARD" && (
        <DashboardPage
          metrics={metrics}
          invoices={invoices}
          canCreate={canCreate}
          onOpenCreate={() => setCreateOpen(true)}
          onOpenInvoice={(inv) => void openInvoice(inv)}
          onNavigate={navigateTo}
        />
      )}

      {currentPage === "INVOICES" && (
        <InvoicesPage
          invoices={filteredInvoices}
          loading={loading}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          search={search}
          onSearchChange={setSearch}
          refreshing={refreshing}
          onRefresh={() => { setRefreshing(true); void loadData(); }}
          onOpenInvoice={(inv) => void openInvoice(inv)}
          canCreate={canCreate}
          onOpenCreate={() => setCreateOpen(true)}
        />
      )}

      {currentPage === "FINANCE" && (
        <FinancePage
          invoices={invoices}
          metrics={metrics}
          loading={loading}
          search={search}
          onSearchChange={setSearch}
          refreshing={refreshing}
          onRefresh={() => { setRefreshing(true); void loadData(); }}
          onOpenInvoice={(inv) => void openInvoice(inv)}
        />
      )}

      {currentPage === "PROJECTS" && (
        <ProjectsPage
          invoices={invoices}
          onNavigateToInvoices={navigateToInvoicesWithSearch}
          onNavigate={navigateTo}
        />
      )}

      {currentPage === "CLIENTS" && (
        <ClientsPage
          invoices={invoices}
          onNavigateToInvoices={navigateToInvoicesWithSearch}
          onNavigate={navigateTo}
        />
      )}

      {currentPage === "REPORTS" && (
        <ReportsPage invoices={invoices} />
      )}

      {currentPage === "USERS" && isAdmin && (
        <UsersPage currentUserId={currentUser.objectId} onLogout={onLogout} />
      )}

      {currentPage === "SETTINGS" && (
        <SettingsPage currentUser={currentUser} />
      )}

      {createOpen && (
        <CreateInvoiceModal
          onClose={() => setCreateOpen(false)}
          onCreated={async () => {
            setCreateOpen(false);
            setActiveFilter("ALL");
            setSearch("");
            await loadData();
          }}
        />
      )}

      {selected && (
        <InvoiceDetail
          invoice={selected}
          roles={currentUser.roles}
          onClose={closeSelectedInvoice}
          onTransition={changeStatus}
          onRegistered={async () => {
            closeSelectedInvoice();
            await loadData();
          }}
          onInvoiceUpdated={async (updated) => {
            setSelected(updated);
            await loadData();
          }}
        />
      )}
    </MainLayout>
  );
}

export default App;
