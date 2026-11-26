import { useState, type FormEvent } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { api, type Invoice, type InvoiceStatus } from "../../api";
import type { AppRole } from "../../auth/roles";
import { Detail, Field, ModalShell, StatusPill } from "../../components/common";
import { formatDate, formatDateTime, formatMoney, statusNames, statusNext } from "./presentation";

export function CreateInvoiceModal({ onClose, onCreated }: {
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await api.createInvoice({
        projectName: String(form.get("projectName")),
        clientName: String(form.get("clientName")),
        purchaseOrderNumber: String(form.get("purchaseOrderNumber") || ""),
        deliveryNoteNumber: String(form.get("deliveryNoteNumber") || ""),
        amount: Number(form.get("amount")),
        currency: String(form.get("currency")),
        supplier: String(form.get("supplier")),
        workDescription: String(form.get("workDescription")),
        zone: String(form.get("zone") || ""),
        serviceMonth: String(form.get("serviceMonth") || ""),
        concept: String(form.get("concept") || "")
      });
      await onCreated();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "No se pudo crear el borrador.");
    } finally {
      setSaving(false);
    }
  }

  return <ModalShell title="Nueva prefactura" subtitle="Crea un expediente en estado borrador." onClose={onClose}>
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Proyecto *" name="projectName" placeholder="Nombre del proyecto" required />
        <Field label="Cliente *" name="clientName" placeholder="Razón social" required />
        <Field label="Proveedor *" name="supplier" placeholder="Empresa prestadora" required />
        <Field label="Importe *" name="amount" type="number" placeholder="0,00" required min="0.01" step="0.01" />
        <Field label="Pedido / PO" name="purchaseOrderNumber" placeholder="Número de pedido" />
        <Field label="Albarán / HES" name="deliveryNoteNumber" placeholder="Número de albarán" />
        <Field label="Zona" name="zone" placeholder="Zona o delegación" />
        <Field label="Mes del servicio" name="serviceMonth" type="month" />
        <Field label="Concepto" name="concept" placeholder="Ej. Inspección" />
        <label className="block"><span className="mb-1.5 block text-[11px] font-medium text-slate-600">Moneda</span><select name="currency" defaultValue="EUR" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-applus-500"><option>EUR</option><option>USD</option><option>COP</option></select></label>
      </div>
      <label className="block"><span className="mb-1.5 block text-[11px] font-medium text-slate-600">Detalle del trabajo *</span><textarea name="workDescription" required rows={3} placeholder="Describe brevemente el servicio realizado" className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-applus-500" /></label>
      {error && <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50">Cancelar</button><button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-applus-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-applus-600 disabled:opacity-60">{saving && <LoaderCircle size={14} className="animate-spin" />}Crear borrador</button></div>
    </form>
  </ModalShell>;
}

export function InvoiceDetail({ invoice, roles, onClose, onTransition, onRegistered }: {
  invoice: Invoice;
  roles: AppRole[];
  onClose: () => void;
  onTransition: (invoice: Invoice, status: InvoiceStatus, reason?: string) => Promise<void>;
  onRegistered: () => Promise<void>;
}) {
  const [rejectionOpen, setRejectionOpen] = useState(false);
  const [reason, setReason] = useState("");
  const next = statusNext[invoice.status];
  const canManageProject = roles.includes("JP") || roles.includes("ADMIN");
  const canManageFinance = roles.includes("FINANZAS") || roles.includes("ADMIN");
  const canAdvance = Boolean(next && (next.status === "IN_BILLING" ? canManageFinance : canManageProject));
  const hasAction = (invoice.status === "SENT_TO_FINANCE" && canManageFinance)
    || (invoice.status === "IN_REVIEW" && canManageProject)
    || (invoice.status === "IN_BILLING" && canManageFinance)
    || Boolean(canAdvance);

  return <ModalShell title={invoice.code} subtitle={`${invoice.clientName} · ${invoice.projectName}`} onClose={onClose}>
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-4"><StatusPill status={invoice.status} /><span className="text-lg font-semibold text-slate-800">{formatMoney(invoice.amount, invoice.currency)}</span></div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-4">
        <Detail label="Cliente" value={invoice.clientName} /><Detail label="Proyecto" value={invoice.projectName} />
        <Detail label="Pedido / PO" value={invoice.purchaseOrderNumber || "Pendiente"} /><Detail label="Albarán / HES" value={invoice.deliveryNoteNumber || "Pendiente"} />
        <Detail label="Proveedor" value={invoice.supplier} /><Detail label="Zona" value={invoice.zone || "—"} />
        <Detail label="Mes del servicio" value={invoice.serviceMonth || "—"} /><Detail label="Creado" value={formatDate(invoice.createdAt)} />
        {invoice.invoiceNumber && <Detail label="N.º de factura" value={invoice.invoiceNumber} />}
        {invoice.trackingNumber && <Detail label="N.º de radicado" value={invoice.trackingNumber} />}
      </div>
      <div className="rounded-lg border border-slate-100 p-3.5"><div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Detalle del trabajo</div><p className="text-xs leading-relaxed text-slate-600">{invoice.workDescription}</p></div>
      <div>
        <h3 className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Historial de actividad</h3>
        <div className="space-y-3">
          {invoice.history?.length ? [...invoice.history].reverse().map((event) => {
            const title = event.action === "CREATED"
              ? "Expediente creado"
              : event.action === "FINANCE_REGISTERED"
                ? "Factura y radicación registradas"
                : event.previousState && event.newState
                  ? `${statusNames[event.previousState]} → ${statusNames[event.newState]}`
                  : event.action;
            return <div key={event.id} className="flex gap-3">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-applus-500" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap justify-between gap-2"><span className="text-xs font-medium text-slate-700">{title}</span><time className="text-[10px] text-slate-400">{formatDateTime(event.createdAt)}</time></div>
                {event.details.reason && <p className="mt-1 text-[11px] text-slate-500">{event.details.reason}</p>}
              </div>
            </div>;
          }) : <p className="text-xs text-slate-400">No hay actividad registrada.</p>}
        </div>
      </div>
      {rejectionOpen && canManageFinance && <div className="space-y-2 rounded-lg border border-rose-100 bg-rose-50/50 p-3"><label className="block text-[11px] font-medium text-slate-700" htmlFor="reject-reason">Motivo de devolución a Jefatura de Proyecto</label><textarea id="reject-reason" value={reason} onChange={(event) => setReason(event.target.value)} rows={2} className="w-full rounded-md border border-slate-200 bg-white p-2 text-xs outline-none focus:border-rose-300" /><button disabled={!reason.trim()} onClick={() => void onTransition(invoice, "FINANCE_REJECTED", reason.trim())} className="rounded-md bg-rose-600 px-3 py-2 text-[11px] font-semibold text-white disabled:opacity-50">Confirmar devolución</button></div>}
      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
        {invoice.status === "SENT_TO_FINANCE" && canManageFinance && <button onClick={() => setRejectionOpen((value) => !value)} className="rounded-lg border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700 hover:bg-rose-50">Devolver a JP</button>}
        {invoice.status === "IN_REVIEW" && canManageProject && <button onClick={() => void onTransition(invoice, "PENDING_SUPPORTS")} className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50">Solicitar soportes</button>}
        {invoice.status === "IN_REVIEW" && canManageProject && <button onClick={() => void onTransition(invoice, "SENT_TO_FINANCE")} className="inline-flex items-center gap-2 rounded-lg bg-applus-500 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-applus-600">Enviar a Finanzas <ArrowRight size={14} /></button>}
        {invoice.status === "IN_BILLING" && canManageFinance && <FinanceRegisterButton invoice={invoice} onRegistered={onRegistered} />}
        {canAdvance && next && <button onClick={() => void onTransition(invoice, next.status)} className="inline-flex items-center gap-2 rounded-lg bg-applus-500 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-applus-600">{next.label} <ArrowRight size={14} /></button>}
        {!hasAction && <span className="self-center text-[11px] text-slate-400">Sin acciones disponibles</span>}
      </div>
    </div>
  </ModalShell>;
}

function FinanceRegisterButton({ invoice, onRegistered }: {
  invoice: Invoice;
  onRegistered: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await api.registerFinance(invoice.id, {
        invoiceNumber: String(form.get("invoiceNumber")),
        invoiceDate: String(form.get("invoiceDate")),
        trackingNumber: String(form.get("trackingNumber")),
        filedDate: String(form.get("filedDate"))
      });
      await onRegistered();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No fue posible registrar la factura.");
    } finally {
      setSaving(false);
    }
  }

  return <>
    <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-lg bg-applus-500 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-applus-600">Registrar factura <ArrowRight size={14} /></button>
    {open && <ModalShell title="Registro de factura" subtitle={`Completa los datos de ${invoice.code}.`} onClose={() => setOpen(false)}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Número de factura *" name="invoiceNumber" placeholder="F-2026-001" required />
        <Field label="Fecha de facturación *" name="invoiceDate" type="date" required />
        <Field label="Número de radicado *" name="trackingNumber" placeholder="RAD-0001" required />
        <Field label="Fecha de radicación *" name="filedDate" type="date" required />
        {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
        <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600">Cancelar</button><button disabled={saving} className="rounded-lg bg-applus-500 px-3 py-2 text-xs font-semibold text-white hover:bg-applus-600 disabled:opacity-60">{saving ? "Guardando…" : "Registrar datos"}</button></div>
      </form>
    </ModalShell>}
  </>;
}
