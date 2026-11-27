import { useState, useMemo } from "react";
import { Download, FileSpreadsheet, Filter, PieChart, TrendingUp } from "lucide-react";
import { api, type Invoice } from "../api";
import { formatMoney, statusNames } from "../features/invoices/presentation";
import { useToast } from "../components/common/Toast";

interface ReportsPageProps {
  invoices: Invoice[];
}

export function ReportsPage({ invoices }: ReportsPageProps) {
  const { showToast } = useToast();
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [filterClient, setFilterClient] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Financial breakdown by status
  const statusStats = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const inv of invoices) {
      const existing = map.get(inv.status) || { count: 0, total: 0 };
      existing.count += 1;
      existing.total += inv.amount;
      map.set(inv.status, existing);
    }
    return Array.from(map.entries()).map(([status, stat]) => ({
      status,
      name: statusNames[status as keyof typeof statusNames] || status,
      ...stat
    }));
  }, [invoices]);

  // Breakdown by month
  const monthStats = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const inv of invoices) {
      const month = inv.serviceMonth || "Sin mes";
      const existing = map.get(month) || { count: 0, total: 0 };
      existing.count += 1;
      existing.total += inv.amount;
      map.set(month, existing);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([month, stat]) => ({ month, ...stat }));
  }, [invoices]);

  const totalAmount = useMemo(
    () => invoices.reduce((acc, curr) => acc + curr.amount, 0),
    [invoices]
  );

  const totalInvoiced = useMemo(
    () =>
      invoices
        .filter((i) => i.status === "INVOICED" || i.status === "FILED" || i.status === "CLOSED")
        .reduce((acc, curr) => acc + curr.amount, 0),
    [invoices]
  );

  function handleDownloadExport() {
    const url = api.getExportCsvUrl({
      status: filterStatus !== "ALL" ? filterStatus : undefined,
      client: filterClient.trim() || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined
    });

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `SGTF_Reporte_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Generando y descargando reporte CSV para Finanzas...", "success");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.035em] text-slate-900 sm:text-[30px]">
            Informes y Reportes Financieros
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Descarga de datos para ERP, conciliación contable y análisis de volúmenes por etapa y mes.
          </p>
        </div>

        <button
          onClick={handleDownloadExport}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
        >
          <FileSpreadsheet size={16} />
          <span>Exportar a Excel / CSV</span>
        </button>
      </div>

      {/* FILTROS AVANZADOS DE EXPORTACIÓN */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-700 mb-3">
          <Filter size={15} className="text-invoice-500" />
          <span>Filtros de Exportación Personalizada</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Estado</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-invoice-500"
            >
              <option value="ALL">Todos los estados</option>
              <option value="FINANCE">Bandeja Finanzas (En facturación)</option>
              <option value="SENT_TO_FINANCE">Enviado a Finanzas</option>
              <option value="INVOICED">Facturados</option>
              <option value="FILED">Radicados</option>
              <option value="FINANCE_REJECTED">Devueltos por Finanzas</option>
              <option value="DRAFT">Borradores</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Cliente</label>
            <input
              type="text"
              placeholder="Filtrar por cliente..."
              value={filterClient}
              onChange={(e) => setFilterClient(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-invoice-500 placeholder:text-slate-400"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Fecha Desde</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-invoice-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Fecha Hasta</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-invoice-500"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
          <span className="text-slate-400 text-[11px]">
            El archivo CSV se genera con codificación UTF-8 BOM compatible con Excel y SAP.
          </span>
          <button
            onClick={handleDownloadExport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
          >
            <Download size={13} />
            <span>Descargar dataset filtrado</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <TrendingUp size={16} className="text-invoice-500" />
            <span>Volumen Total Gestionado</span>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{formatMoney(totalAmount)}</div>
          <div className="mt-1 text-[11px] text-slate-400">{invoices.length} expedientes totales</div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <PieChart size={16} className="text-emerald-500" />
            <span>Facturado / Radicado</span>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700">{formatMoney(totalInvoiced)}</div>
          <div className="mt-1 text-[11px] text-slate-400">
            {totalAmount > 0 ? ((totalInvoiced / totalAmount) * 100).toFixed(1) : 0}% del volumen total
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Download size={16} className="text-blue-500" />
            <span>Exportación Directa</span>
          </div>
          <div className="mt-3">
            <button
              onClick={handleDownloadExport}
              className="text-xs font-semibold text-invoice-600 hover:text-invoice-700"
            >
              Descargar reporte con filtros aplicados →
            </button>
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Compatible con SAP, Navision y Excel</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Desglose por Estado */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <h2 className="text-sm font-semibold text-slate-800">Distribución por Estado del Flujo</h2>
          <div className="mt-4 divide-y divide-slate-100 text-xs">
            {statusStats.map((st) => (
              <div key={st.status} className="flex items-center justify-between py-2.5">
                <div>
                  <span className="font-medium text-slate-800">{st.name}</span>
                  <span className="ml-2 text-[10px] text-slate-400">({st.count} exp.)</span>
                </div>
                <div className="font-semibold text-slate-900">{formatMoney(st.total)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Desglose por Mes de Servicio */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <h2 className="text-sm font-semibold text-slate-800">Facturación por Mes del Servicio</h2>
          <div className="mt-4 divide-y divide-slate-100 text-xs">
            {monthStats.map((m) => (
              <div key={m.month} className="flex items-center justify-between py-2.5">
                <div>
                  <span className="font-medium text-slate-800">{m.month}</span>
                  <span className="ml-2 text-[10px] text-slate-400">({m.count} exp.)</span>
                </div>
                <div className="font-semibold text-slate-900">{formatMoney(m.total)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
