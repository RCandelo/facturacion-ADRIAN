import { Activity, LoaderCircle, Search, SlidersHorizontal } from "lucide-react";
import type { Invoice, InvoiceStatus } from "../../api";
import { FilterTab, StatusPill } from "../../components/common";
import { formatDate, formatMoney } from "./presentation";

export type InvoiceFilter = "ALL" | "FINANCE" | InvoiceStatus;

interface InvoiceTableProps {
  invoices: Invoice[];
  loading: boolean;
  activeFilter: InvoiceFilter;
  onFilterChange: (filter: InvoiceFilter) => void;
  search: string;
  onSearchChange: (search: string) => void;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenInvoice: (invoice: Invoice) => void;
}

export function InvoiceTable({
  invoices,
  loading,
  activeFilter,
  onFilterChange,
  search,
  onSearchChange,
  refreshing,
  onRefresh,
  onOpenInvoice
}: InvoiceTableProps) {
  return <section id="invoices" className="mt-6 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 md:px-6">
      <div><h2 className="text-[15px] font-semibold text-[#1c2938]">Expedientes recientes</h2><p className="mt-1 text-xs text-slate-500">Consulta y actualiza el flujo de facturación</p></div>
      <div className="flex w-full items-center gap-2 sm:w-auto">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-slate-400 sm:w-[230px]">
          <Search size={15} /><input value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Buscar expediente..." className="w-full bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400" />
        </label>
        <button onClick={() => onFilterChange("ALL")} aria-label="Limpiar filtro" className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"><SlidersHorizontal size={16} /></button>
        <button aria-label="Actualizar expedientes" onClick={onRefresh} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"><Activity size={16} className={refreshing ? "animate-spin" : ""} /></button>
      </div>
    </div>
    <div className="scrollbar-none flex gap-1 overflow-x-auto border-b border-slate-100 px-5 md:px-6">
      <FilterTab label="Todos" active={activeFilter === "ALL"} onClick={() => onFilterChange("ALL")} />
      <FilterTab label="En revisión" active={activeFilter === "IN_REVIEW"} onClick={() => onFilterChange("IN_REVIEW")} />
      <FilterTab label="Finanzas" active={activeFilter === "FINANCE"} onClick={() => onFilterChange("FINANCE")} />
      <FilterTab label="Devueltos" active={activeFilter === "FINANCE_REJECTED"} onClick={() => onFilterChange("FINANCE_REJECTED")} />
      <FilterTab label="Radicados" active={activeFilter === "FILED"} onClick={() => onFilterChange("FILED")} />
    </div>
    <div className="overflow-x-auto">
      <table className="w-full min-w-[790px] border-collapse text-left">
        <thead><tr className="bg-slate-50/70 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
          <th className="px-6 py-3.5">Expediente</th><th className="px-4 py-3.5">Cliente / Proyecto</th><th className="px-4 py-3.5">Importe</th><th className="px-4 py-3.5">Estado</th><th className="px-4 py-3.5">Creado</th><th className="px-5 py-3.5 text-right">Acción</th>
        </tr></thead>
        <tbody className="divide-y divide-slate-100">
          {loading ? <tr><td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-400"><LoaderCircle size={19} className="mx-auto mb-2 animate-spin" />Cargando expedientes…</td></tr>
            : invoices.length === 0 ? <tr><td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-400">No se encontraron expedientes.</td></tr>
              : invoices.map((invoice) => (
                <tr key={invoice.id} onClick={() => onOpenInvoice(invoice)} className="cursor-pointer transition hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-6 py-4"><span className="text-xs font-semibold text-[#35475a]">{invoice.code}</span><span className="mt-1 block text-[10px] text-slate-400">{invoice.concept || "Prefactura"}</span></td>
                  <td className="max-w-[230px] px-4 py-4"><span className="block truncate text-xs font-medium text-slate-700">{invoice.clientName}</span><span className="mt-1 block truncate text-[11px] text-slate-400">{invoice.projectName}</span></td>
                  <td className="whitespace-nowrap px-4 py-4 text-xs font-semibold text-slate-700">{formatMoney(invoice.amount, invoice.currency)}</td>
                  <td className="whitespace-nowrap px-4 py-4"><StatusPill status={invoice.status} /></td>
                  <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">{formatDate(invoice.createdAt)}</td>
                  <td className="whitespace-nowrap px-5 py-4 text-right"><button onClick={(event) => { event.stopPropagation(); onOpenInvoice(invoice); }} className="rounded-md px-2 py-1.5 text-[11px] font-medium text-invoice-700 hover:bg-invoice-50">Ver detalle</button></td>
                </tr>
              ))}
        </tbody>
      </table>
    </div>
    <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3.5 text-[11px] text-slate-400"><span>Mostrando {invoices.length} expediente(s)</span><span>Datos conectados a PostgreSQL</span></div>
  </section>;
}
