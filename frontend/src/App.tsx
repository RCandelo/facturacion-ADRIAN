import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowRight, Bell, BriefcaseBusiness,
  CalendarDays, ChevronDown, CircleAlert, CircleCheck, CircleDollarSign,
  Clock3, FileText, LayoutDashboard, Menu, Plus, Settings2, Users, X
} from "lucide-react";
import { api, type Invoice, type InvoiceStatus, type Metrics } from "./api";
import { NavItem, MetricCard, FlowCard } from "./components/common";
import type { AuthenticatedUser } from "./auth/roles";
import { roleNames } from "./auth/roles";
import { UserManagement } from "./features/admin/UserManagement";
import { CreateInvoiceModal, InvoiceDetail } from "./features/invoices/InvoiceDialogs";
import { InvoiceTable, type InvoiceFilter } from "./features/invoices/InvoiceTable";
import { formatMoney, segment } from "./features/invoices/presentation";

function App({ currentUser, onLogout }: { currentUser: AuthenticatedUser; onLogout: () => Promise<void> }) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<InvoiceFilter>("ALL");
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const canCreate = currentUser.roles.includes("JP") || currentUser.roles.includes("ADMIN");
  const isAdmin = currentUser.roles.includes("ADMIN");
  const displayName = currentUser.name || currentUser.email || "Usuario";
  const initials = displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const roleLabel = currentUser.roles.map((role) => roleNames[role]).join(", ");
  const dateLabel = new Intl.DateTimeFormat("es-ES", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  }).format(new Date()).toLocaleUpperCase("es-ES");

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

  const filteredInvoices = useMemo(
    () => activeFilter === "ALL" ? invoices
      : activeFilter === "FINANCE" ? invoices.filter((invoice) => invoice.status === "SENT_TO_FINANCE" || invoice.status === "IN_BILLING")
        : invoices.filter((invoice) => invoice.status === activeFilter),
    [activeFilter, invoices]
  );

  async function changeStatus(invoice: Invoice, targetStatus: InvoiceStatus, reason?: string) {
    try {
      await api.transition(invoice.id, targetStatus, reason);
      setSelected(null);
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "No se pudo actualizar el expediente.");
    }
  }

  async function openInvoice(invoice: Invoice) {
    setSelected(invoice);
    try {
      setSelected(await api.getInvoice(invoice.id));
    } catch (detailError) {
      setError(detailError instanceof Error ? detailError.message : "No se pudo cargar el detalle del expediente.");
    }
  }

  async function logout() {
    try {
      await onLogout();
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : "No se pudo cerrar la sesión.");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {mobileNav && <button aria-label="Cerrar menú" onClick={() => setMobileNav(false)} className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col bg-applus-dark text-white transition-transform lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-6">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-applus-500 text-sm font-bold tracking-tight">A+</div>
          <div>
            <div className="text-[13px] font-semibold tracking-wide">APPLUS+</div>
            <div className="mt-0.5 text-[10px] tracking-[0.18em] text-slate-400">GESTIÓN FINANCIERA</div>
          </div>
          <button onClick={() => setMobileNav(false)} className="ml-auto lg:hidden"><X size={18} /></button>
        </div>
        <div className="px-4 pt-7">
          <div className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Espacio de trabajo</div>
          <nav className="space-y-1">
            <NavItem icon={<LayoutDashboard size={17} />} label="Resumen" active onClick={() => { window.scrollTo({ top: 0, behavior: "smooth" }); setMobileNav(false); }} />
            <NavItem icon={<FileText size={17} />} label="Expedientes" count={metrics?.active} onClick={() => { setActiveFilter("ALL"); document.getElementById("invoices")?.scrollIntoView({ behavior: "smooth" }); setMobileNav(false); }} />
            <NavItem icon={<CircleDollarSign size={17} />} label="Bandeja de Finanzas" count={metrics?.finance_queue} onClick={() => { setActiveFilter("FINANCE"); document.getElementById("invoices")?.scrollIntoView({ behavior: "smooth" }); setMobileNav(false); }} />
            <NavItem icon={<BriefcaseBusiness size={17} />} label="Proyectos" disabled />
            <NavItem icon={<Users size={17} />} label="Clientes" disabled />
            <NavItem icon={<Activity size={17} />} label="Informes" disabled />
          </nav>
          <div className="mb-3 mt-9 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Administración</div>
          <NavItem icon={<Settings2 size={17} />} label="Configuración" disabled />
          {isAdmin && <NavItem icon={<Users size={17} />} label="Usuarios" onClick={() => document.getElementById("user-management")?.scrollIntoView({ behavior: "smooth" })} />}
        </div>
        <div className="mt-auto border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/[0.06] p-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-applus-100 text-xs font-semibold text-applus-900">{initials}</div>
            <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-medium">{displayName}</div>
            <div className="mt-0.5 text-[11px] text-slate-400">{roleLabel}</div>
            </div>
            <ChevronDown size={15} className="text-slate-400" />
          </div>
          <div className="px-3 pt-3 text-[10px] text-slate-500">SGTF <span className="float-right">v0.1.0</span></div>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-md md:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileNav(true)} aria-label="Abrir menú" className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"><Menu size={19} /></button>
            <div className="hidden text-xs text-slate-400 sm:block">SGTF <span className="mx-2 text-slate-300">/</span> <span className="text-slate-600">Resumen</span></div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-500 md:flex">
              <CalendarDays size={14} /><span>{new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" }).format(new Date())}</span><ChevronDown size={13} className="ml-1 text-slate-400" />
            </div>
            <button aria-label="Notificaciones" className="relative rounded-lg p-2.5 text-slate-500 hover:bg-slate-100"><Bell size={18} /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-applus-500" /></button>
            <div className="hidden h-8 w-px bg-slate-200 sm:block" />
            <button onClick={() => void logout()} title="Cerrar sesión" aria-label="Cerrar sesión" className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-applus-50 text-[11px] font-semibold text-applus-700">{initials}</div>
              <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-5 py-7 md:px-8 md:py-9">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-medium text-slate-400">{dateLabel}</p>
              <h1 className="text-[26px] font-semibold tracking-[-0.035em] text-slate-900 sm:text-[30px]">Resumen de facturación</h1>
              <p className="mt-1.5 text-sm text-slate-500">Visibilidad completa de tu operación y expedientes.</p>
            </div>
            {canCreate && <button onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-2 rounded-lg bg-applus-500 px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm shadow-orange-900/10 transition hover:bg-applus-600">
              <Plus size={16} strokeWidth={2.5} /> Nueva prefactura
            </button>}
          </div>

          {error && (
            <div role="alert" className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <span className="flex items-center gap-2"><CircleAlert size={16} />{error}</span>
              <button onClick={() => { setRefreshing(true); void loadData(); }} className="shrink-0 font-medium underline">Reintentar</button>
            </div>
          )}

          <section aria-label="Indicadores" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard title="Expedientes activos" value={metrics?.active} detail="En todas las etapas" icon={<FileText size={18} />} tone="blue" />
            <MetricCard title="En bandeja de Finanzas" value={metrics?.finance_queue} detail="Pendientes de gestión" icon={<Clock3 size={18} />} tone="amber" />
            <MetricCard title="Facturado este mes" value={metrics ? formatMoney(metrics.billed_this_month) : undefined} detail="Importe emitido en el mes actual" icon={<CircleDollarSign size={18} />} tone="green" />
            <MetricCard title="Devueltos para revisión" value={metrics?.needs_attention} detail="Necesitan atención prioritaria" icon={<CircleAlert size={18} />} tone="red" />
          </section>

          <section className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-[1.65fr_1fr]">
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#1c2938]">Flujo de expedientes</h2>
                  <p className="mt-1 text-xs text-slate-500">Distribución actual por etapa de proceso</p>
                </div>
                <button className="flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-600 hover:bg-slate-50"><CalendarDays size={13} /> Este mes <ChevronDown size={12} /></button>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <FlowCard label="En revisión JP" value={metrics?.in_review} tint="bg-violet-500" />
                <FlowCard label="Bandeja Finanzas" value={metrics?.finance_queue} tint="bg-blue-500" />
                <FlowCard label="Radicados" value={metrics?.filed} tint="bg-teal-500" />
              </div>
              <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="flex h-full w-full">
                  <span className="bg-violet-500" style={{ width: `${segment(metrics?.in_review, metrics?.active)}%` }} />
                  <span className="bg-blue-500" style={{ width: `${segment(metrics?.finance_queue, metrics?.active)}%` }} />
                  <span className="bg-teal-500" style={{ width: `${segment(metrics?.filed, metrics?.active)}%` }} />
                  <span className="flex-1 bg-slate-100" />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400"><span>Según registros actuales</span><span>{metrics?.active ?? "—"} expedientes activos</span></div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] md:p-6">
              <div className="flex items-start justify-between">
                <div><h2 className="text-[15px] font-semibold text-[#1c2938]">Alertas y seguimiento</h2><p className="mt-1 text-xs text-slate-500">Elementos que requieren atención</p></div>
                <span className="rounded-md bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-600">{metrics?.needs_attention ?? 0} abiertas</span>
              </div>
              {metrics?.needs_attention ? (
                <button onClick={() => { setActiveFilter("FINANCE_REJECTED"); document.getElementById("invoices")?.scrollIntoView({ behavior: "smooth" }); }} className="mt-5 flex w-full items-start gap-3 rounded-lg border border-rose-100 bg-rose-50/60 p-3.5 text-left hover:bg-rose-50">
                  <span className="mt-0.5 rounded-full bg-rose-100 p-1.5 text-rose-600"><CircleAlert size={14} /></span>
                  <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-slate-700">Expedientes devueltos</span><span className="mt-1 block text-[11px] leading-relaxed text-slate-500">{metrics.needs_attention} expediente(s) esperan corrección de Finanzas.</span></span>
                  <ArrowRight size={14} className="mt-1 text-slate-400" />
                </button>
              ) : (
                <div className="mt-5 flex items-center gap-3 rounded-lg border border-emerald-100 bg-emerald-50/50 p-4">
                  <span className="rounded-full bg-emerald-100 p-1.5 text-emerald-700"><CircleCheck size={15} /></span>
                  <span className="text-xs text-slate-600">No hay expedientes devueltos pendientes.</span>
                </div>
              )}
              <div className="mt-3 flex items-center gap-3 rounded-lg border border-slate-100 p-3.5">
                <span className="rounded-full bg-amber-50 p-1.5 text-amber-600"><Clock3 size={14} /></span>
                <span className="min-w-0 flex-1"><span className="block text-xs font-medium text-slate-700">SLA de Finanzas</span><span className="mt-1 block text-[11px] text-slate-500">Objetivo de procesamiento: 48 horas</span></span>
                <span className="text-[11px] font-medium text-slate-500">Objetivo</span>
              </div>
            </div>
          </section>

          <InvoiceTable
            invoices={filteredInvoices}
            loading={loading}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
            search={search}
            onSearchChange={setSearch}
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); void loadData(); }}
            onOpenInvoice={(invoice) => void openInvoice(invoice)}
          />
          {isAdmin && <UserManagement currentUserId={currentUser.objectId} onLogout={onLogout} />}
          <footer className="flex flex-wrap items-center justify-between gap-2 py-6 text-[10px] text-slate-400"><span>© {new Date().getFullYear()} Applus+ · Sistema de Gestión y Trazabilidad de Facturación</span><span>Los indicadores reflejan información registrada en la plataforma.</span></footer>
        </main>
      </div>

      {createOpen && <CreateInvoiceModal onClose={() => setCreateOpen(false)} onCreated={async () => { setCreateOpen(false); setActiveFilter("ALL"); setSearch(""); await loadData(); }} />}
      {selected && <InvoiceDetail invoice={selected} roles={currentUser.roles} onClose={() => setSelected(null)} onTransition={changeStatus} onRegistered={async () => { setSelected(null); await loadData(); }} />}
    </div>
  );
}

export default App;
