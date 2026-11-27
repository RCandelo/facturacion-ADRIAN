import { Plus } from "lucide-react";
import type { Invoice } from "../api";
import { InvoiceTable, type InvoiceFilter } from "../features/invoices/InvoiceTable";

interface InvoicesPageProps {
  invoices: Invoice[];
  loading: boolean;
  activeFilter: InvoiceFilter;
  onFilterChange: (filter: InvoiceFilter) => void;
  search: string;
  onSearchChange: (search: string) => void;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenInvoice: (invoice: Invoice) => void;
  canCreate: boolean;
  onOpenCreate: () => void;
}

export function InvoicesPage({
  invoices,
  loading,
  activeFilter,
  onFilterChange,
  search,
  onSearchChange,
  refreshing,
  onRefresh,
  onOpenInvoice,
  canCreate,
  onOpenCreate
}: InvoicesPageProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.035em] text-slate-900 sm:text-[30px]">
            Bandeja de Expedientes
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Gestión integral, búsqueda, filtrado y ciclo de vida de prefacturas y soportes.
          </p>
        </div>
        {canCreate && (
          <button
            onClick={onOpenCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-invoice-500 px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm shadow-orange-900/10 transition hover:bg-invoice-600"
          >
            <Plus size={16} strokeWidth={2.5} /> Nueva prefactura
          </button>
        )}
      </div>

      <InvoiceTable
        invoices={invoices}
        loading={loading}
        activeFilter={activeFilter}
        onFilterChange={onFilterChange}
        search={search}
        onSearchChange={onSearchChange}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onOpenInvoice={onOpenInvoice}
      />
    </div>
  );
}
