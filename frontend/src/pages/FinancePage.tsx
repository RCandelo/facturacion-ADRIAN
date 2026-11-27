import { FileSpreadsheet } from "lucide-react";
import { api, type Invoice, type Metrics } from "../api";
import { InvoiceTable } from "../features/invoices/InvoiceTable";
import { useToast } from "../components/common/Toast";

interface FinancePageProps {
  invoices: Invoice[];
  metrics: Metrics | null;
  loading: boolean;
  search: string;
  onSearchChange: (search: string) => void;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenInvoice: (invoice: Invoice) => void;
}

export function FinancePage({
  invoices,
  metrics,
  loading,
  search,
  onSearchChange,
  refreshing,
  onRefresh,
  onOpenInvoice
}: FinancePageProps) {
  const financeInvoices = invoices.filter(
    (inv) => inv.status === "SENT_TO_FINANCE" || inv.status === "IN_BILLING"
  );
  const { showToast } = useToast();

  function exportFinanceQueue() {
    const url = api.getExportCsvUrl({ status: "FINANCE" });
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `SGTF_Cola_Finanzas_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Descargando expedientes pendientes de Finanzas...", "success");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-[26px] font-semibold tracking-[-0.035em] text-slate-900 sm:text-[30px]">
              Bandeja de Finanzas
            </h1>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              {metrics?.finance_queue ?? financeInvoices.length} expedientes en cola
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Expedientes revisados por Jefatura listos para validación contable, emisión en ERP y radicación.
          </p>
        </div>

        <button
          onClick={exportFinanceQueue}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
        >
          <FileSpreadsheet size={15} />
          <span>Exportar cola de Finanzas (CSV)</span>
        </button>
      </div>

      <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 text-xs text-blue-800">
        <span className="font-semibold">Instrucciones de Finanzas:</span> Selecciona cualquier expediente para
        revisar los soportes adjuntos (albaranes, pedidos). Puedes aprobarlo registrando el número de factura y
        radicado, o devolverlo al Jefe de Proyecto indicando un motivo.
      </div>

      <InvoiceTable
        invoices={financeInvoices}
        loading={loading}
        activeFilter="FINANCE"
        onFilterChange={() => {}}
        search={search}
        onSearchChange={onSearchChange}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onOpenInvoice={onOpenInvoice}
      />
    </div>
  );
}
