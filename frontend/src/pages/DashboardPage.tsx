import { useState, useEffect } from "react";
import {
  ArrowRight, CheckCircle2, CircleAlert, CircleDollarSign,
  Clock3, FileText, Plus, ShieldAlert, Timer
} from "lucide-react";
import { api, type Invoice, type Metrics, type SLAAlertItem } from "../api";
import { MetricCard, FlowCard, StatusPill } from "../components/common";
import { formatDate, formatMoney, segment } from "../features/invoices/presentation";
import type { AppPage } from "../types/navigation";

interface DashboardPageProps {
  metrics: Metrics | null;
  invoices: Invoice[];
  canCreate: boolean;
  onOpenCreate: () => void;
  onOpenInvoice: (invoice: Invoice) => void;
  onNavigate: (page: AppPage, filter?: string) => void;
}

export function DashboardPage({
  metrics,
  invoices,
  canCreate,
  onOpenCreate,
  onOpenInvoice,
  onNavigate
}: DashboardPageProps) {
  const [slaAlerts, setSlaAlerts] = useState<SLAAlertItem[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState(true);

  useEffect(() => {
    api.getSLAAlerts()
      .then((data) => setSlaAlerts(data))
      .catch((err) => console.error("Error al cargar alertas SLA:", err))
      .finally(() => setLoadingAlerts(false));
  }, []);

  const dateLabel = new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date()).toLocaleUpperCase("es-ES");

  const severityBadges: Record<string, string> = {
    CRITICAL: "bg-rose-100 text-rose-800 border-rose-200",
    HIGH: "bg-amber-100 text-amber-800 border-amber-200",
    MEDIUM: "bg-blue-100 text-blue-800 border-blue-200"
  };

  const severityLabels: Record<string, string> = {
    CRITICAL: "Crítico",
    HIGH: "Urgente",
    MEDIUM: "Atención"
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-medium text-slate-400">{dateLabel}</p>
          <h1 className="text-[26px] font-semibold tracking-[-0.035em] text-slate-900 sm:text-[30px]">
            Resumen de facturación
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Indicadores clave de rendimiento, estados de expedientes y cuellos de botella.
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

      <section aria-label="Indicadores" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Expedientes activos"
          value={metrics?.active}
          detail="En todas las etapas"
          icon={<FileText size={18} />}
          tone="blue"
        />
        <MetricCard
          title="En bandeja de Finanzas"
          value={metrics?.finance_queue}
          detail="Pendientes de gestión"
          icon={<Clock3 size={18} />}
          tone="amber"
        />
        <MetricCard
          title="Facturado este mes"
          value={metrics ? formatMoney(metrics.billed_this_month) : undefined}
          detail="Importe emitido en el mes actual"
          icon={<CircleDollarSign size={18} />}
          tone="green"
        />
        <MetricCard
          title="Devueltos para revisión"
          value={metrics?.needs_attention}
          detail="Necesitan atención prioritaria"
          icon={<CircleAlert size={18} />}
          tone="red"
        />
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.5fr_1.2fr]">
        {/* Flujo de expedientes */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-[#1c2938]">Flujo de expedientes</h2>
              <p className="mt-1 text-xs text-slate-500">Distribución actual por etapa de proceso</p>
            </div>
            <button
              onClick={() => onNavigate("INVOICES")}
              className="flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
            >
              Ver expedientes <ArrowRight size={12} />
            </button>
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
          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
            <span>Según registros actuales</span>
            <span>{metrics?.active ?? "—"} expedientes activos</span>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <Clock3 size={14} className="text-amber-500" />
              <span>SLA Finanzas objetivo: <strong>48 horas</strong></span>
            </span>
            <button
              onClick={() => onNavigate("REPORTS")}
              className="font-semibold text-invoice-600 hover:text-invoice-700"
            >
              Ver reporte detallado →
            </button>
          </div>
        </div>

        {/* MONITOR DE SLAS Y CUELLOS DE BOTELLA */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] md:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldAlert size={18} className="text-rose-600" />
                  <h2 className="text-[15px] font-semibold text-[#1c2938]">Monitor de SLAs y Cuellos de Botella</h2>
                </div>
                <p className="mt-1 text-xs text-slate-500">Alertas de tiempos máximos de permanencia por etapa</p>
              </div>
              <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                slaAlerts.length > 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"
              }`}>
                {slaAlerts.length} {slaAlerts.length === 1 ? "alerta" : "alertas"}
              </span>
            </div>

            {loadingAlerts ? (
              <div className="py-8 text-center text-xs text-slate-400">Calculando tiempos de ciclo...</div>
            ) : slaAlerts.length === 0 ? (
              <div className="mt-5 rounded-lg border border-emerald-100 bg-emerald-50/50 p-4 text-center">
                <CheckCircle2 size={24} className="mx-auto mb-1 text-emerald-600" />
                <p className="text-xs font-semibold text-emerald-800">Todos los expedientes cumplen los SLAs</p>
                <p className="mt-0.5 text-[11px] text-emerald-700">
                  Ningún expediente excede los límites de 48h en Finanzas ni 72h en revisión.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                {slaAlerts.slice(0, 4).map((alert) => {
                  const matchingInv = invoices.find((i) => i.id === alert.invoiceId);
                  return (
                    <div
                      key={alert.id}
                      onClick={() => matchingInv && onOpenInvoice(matchingInv)}
                      className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50/60 p-3 hover:bg-slate-50 hover:border-slate-300 transition"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800 text-xs">{alert.code}</span>
                        <div className="flex items-center gap-1.5">
                          <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${severityBadges[alert.severity]}`}>
                            {severityLabels[alert.severity]}
                          </span>
                          <span className="flex items-center gap-1 text-[10px] text-slate-500">
                            <Timer size={11} /> {alert.hoursElapsed}h
                          </span>
                        </div>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600 leading-tight">
                        {alert.message}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                        <span className="truncate">{alert.clientName} · {alert.projectName}</span>
                        <span className="font-medium text-slate-700">{formatMoney(alert.amount, alert.currency)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3 flex justify-between items-center text-xs">
            <span className="text-[11px] text-slate-400">Reglas: Finanzas 48h · Devoluciones 24h</span>
            {slaAlerts.length > 4 && (
              <button
                onClick={() => onNavigate("INVOICES")}
                className="font-semibold text-invoice-600 hover:text-invoice-700 text-[11px]"
              >
                Ver todas ({slaAlerts.length}) →
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Vista previa de expedientes recientes */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#1c2938]">Últimos expedientes creados</h2>
            <p className="mt-0.5 text-xs text-slate-500">Resumen rápido de las prefacturas más recientes.</p>
          </div>
          <button
            onClick={() => onNavigate("INVOICES")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-invoice-600 hover:text-invoice-700"
          >
            Ver bandeja completa <ArrowRight size={14} />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="py-2.5 font-medium">Código</th>
                <th className="py-2.5 font-medium">Cliente / Proyecto</th>
                <th className="py-2.5 font-medium">Importe</th>
                <th className="py-2.5 font-medium">Estado</th>
                <th className="py-2.5 font-medium">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-600">
              {invoices.slice(0, 5).map((inv) => (
                <tr
                  key={inv.id}
                  onClick={() => onOpenInvoice(inv)}
                  className="cursor-pointer transition hover:bg-slate-50"
                >
                  <td className="py-3 font-semibold text-slate-900">{inv.code}</td>
                  <td className="py-3">
                    <div className="font-medium text-slate-800">{inv.clientName}</div>
                    <div className="text-[11px] text-slate-400">{inv.projectName}</div>
                  </td>
                  <td className="py-3 font-medium text-slate-900">{formatMoney(inv.amount, inv.currency)}</td>
                  <td className="py-3">
                    <StatusPill status={inv.status} />
                  </td>
                  <td className="py-3 text-[11px] text-slate-400">{formatDate(inv.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
