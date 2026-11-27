import type { InvoiceStatus } from "../../api";

export const statusNames: Record<InvoiceStatus, string> = {
  DRAFT: "Borrador",
  SENT_TO_CLIENT: "Enviado al cliente",
  PENDING_SUPPORTS: "Pendiente de soportes",
  IN_REVIEW: "En revisión",
  SENT_TO_FINANCE: "Enviado a Finanzas",
  IN_BILLING: "En facturación",
  FINANCE_REJECTED: "Devuelto por Finanzas",
  INVOICED: "Facturado",
  FILED: "Radicado",
  CLOSED: "Cerrado",
  CANCELLED: "Anulado"
};

const statusStyle: Record<InvoiceStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  SENT_TO_CLIENT: "bg-sky-50 text-sky-700",
  PENDING_SUPPORTS: "bg-amber-50 text-amber-700",
  IN_REVIEW: "bg-violet-50 text-violet-700",
  SENT_TO_FINANCE: "bg-blue-50 text-blue-700",
  IN_BILLING: "bg-indigo-50 text-indigo-700",
  FINANCE_REJECTED: "bg-rose-50 text-rose-700",
  INVOICED: "bg-emerald-50 text-emerald-700",
  FILED: "bg-teal-50 text-teal-700",
  CLOSED: "bg-slate-100 text-slate-600",
  CANCELLED: "bg-slate-100 text-slate-500"
};

export const statusNext: Partial<Record<InvoiceStatus, { status: InvoiceStatus; label: string }>> = {
  DRAFT: { status: "SENT_TO_CLIENT", label: "Marcar enviado al cliente" },
  SENT_TO_CLIENT: { status: "PENDING_SUPPORTS", label: "Confirmar solicitud de soportes" },
  PENDING_SUPPORTS: { status: "IN_REVIEW", label: "Iniciar revisión" },
  SENT_TO_FINANCE: { status: "IN_BILLING", label: "Tomar para facturación" },
  FINANCE_REJECTED: { status: "IN_REVIEW", label: "Volver a revisión" },
  INVOICED: { status: "FILED", label: "Registrar radicación" },
  FILED: { status: "CLOSED", label: "Cerrar expediente" }
};

export const getGlobalCurrency = () => {
  if (typeof window !== "undefined") {
    return localStorage.getItem("sgtf_default_currency") || "USD";
  }
  return "USD";
};

export const setGlobalCurrency = (currency: string) => {
  if (typeof window !== "undefined") {
    localStorage.setItem("sgtf_default_currency", currency);
    window.dispatchEvent(new Event("sgtf_currency_change"));
  }
};

export const formatMoney = (amount: number, currency?: string) => {
  const curr = currency || getGlobalCurrency();
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: curr,
    maximumFractionDigits: 2
  }).format(amount);
};

export const formatDate = (date: string) => {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const value = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(date);
  return new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", year: "numeric" }).format(value);
};

export const formatDateTime = (date: string) =>
  new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeStyle: "short" }).format(new Date(date));

export function segment(value?: number, total?: number) {
  if (!value || !total) return 0;
  return Math.max(0, Math.min(100, value / total * 100));
}

export function statusClassName(status: InvoiceStatus) {
  return statusStyle[status];
}
