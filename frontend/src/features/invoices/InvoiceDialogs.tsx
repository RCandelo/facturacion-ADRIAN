import { useState, useEffect, useRef, useCallback, type FormEvent, type ChangeEvent } from "react";
import { ArrowRight, LoaderCircle, Paperclip, Upload, Trash2, Download, ExternalLink, FileText, Sparkles } from "lucide-react";
import { api, type Invoice, type InvoiceStatus, type InvoiceDocument, type DocumentType } from "../../api";
import type { AppRole } from "../../auth/roles";
import { Detail, Field, ModalShell, StatusPill } from "../../components/common";
import { useToast } from "../../components/common/Toast";
import { ConfirmModal } from "../../components/common/ConfirmModal";
import { ApplyExtractionModal } from "./ApplyExtractionModal";
import { formatDate, formatDateTime, formatMoney, getGlobalCurrency, statusNames, statusNext } from "./presentation";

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
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-medium text-slate-600">Moneda</span>
          <select
            name="currency"
            defaultValue={getGlobalCurrency()}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-invoice-500"
          >
            <option value="USD">USD ($ - Dólar estadounidense)</option>
            <option value="EUR">EUR (€ - Euro)</option>
            <option value="COP">COP ($ - Peso colombiano)</option>
            <option value="MXN">MXN ($ - Peso mexicano)</option>
            <option value="GBP">GBP (£ - Libra esterlina)</option>
          </select>
        </label>
      </div>
      <label className="block"><span className="mb-1.5 block text-[11px] font-medium text-slate-600">Detalle del trabajo *</span><textarea name="workDescription" required rows={3} placeholder="Describe brevemente el servicio realizado" className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-invoice-500" /></label>
      {error && <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50">Cancelar</button><button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-invoice-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-invoice-600 disabled:opacity-60">{saving && <LoaderCircle size={14} className="animate-spin" />}Crear borrador</button></div>
    </form>
  </ModalShell>;
}

export function InvoiceDetail({ invoice, roles, onClose, onTransition, onRegistered, onInvoiceUpdated }: {
  invoice: Invoice;
  roles: AppRole[];
  onClose: () => void;
  onTransition: (invoice: Invoice, status: InvoiceStatus, reason?: string) => Promise<void>;
  onRegistered: () => Promise<void>;
  onInvoiceUpdated?: (invoice: Invoice) => void;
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
      <InvoiceDocumentsSection invoiceId={invoice.id} canUpload={canManageProject || canManageFinance} canDelete={canManageProject || canManageFinance} onInvoiceUpdated={onInvoiceUpdated} />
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
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-invoice-500" />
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
        {invoice.status === "IN_REVIEW" && canManageProject && <button onClick={() => void onTransition(invoice, "SENT_TO_FINANCE")} className="inline-flex items-center gap-2 rounded-lg bg-invoice-500 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-invoice-600">Enviar a Finanzas <ArrowRight size={14} /></button>}
        {invoice.status === "IN_BILLING" && canManageFinance && <FinanceRegisterButton invoice={invoice} onRegistered={onRegistered} />}
        {canAdvance && next && <button onClick={() => void onTransition(invoice, next.status)} className="inline-flex items-center gap-2 rounded-lg bg-invoice-500 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-invoice-600">{next.label} <ArrowRight size={14} /></button>}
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
    <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-lg bg-invoice-500 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-invoice-600">Registrar factura <ArrowRight size={14} /></button>
    {open && <ModalShell title="Registro de factura" subtitle={`Completa los datos de ${invoice.code}.`} onClose={() => setOpen(false)}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Número de factura *" name="invoiceNumber" placeholder="F-2026-001" required />
        <Field label="Fecha de facturación *" name="invoiceDate" type="date" required />
        <Field label="Número de radicado *" name="trackingNumber" placeholder="RAD-0001" required />
        <Field label="Fecha de radicación *" name="filedDate" type="date" required />
        {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
        <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600">Cancelar</button><button disabled={saving} className="rounded-lg bg-invoice-500 px-3 py-2 text-xs font-semibold text-white hover:bg-invoice-600 disabled:opacity-60">{saving ? "Guardando…" : "Registrar datos"}</button></div>
      </form>
    </ModalShell>}
  </>;
}

const docTypeLabels: Record<DocumentType, string> = {
  ALBARAN: "Albarán / HES",
  PEDIDO: "Pedido / PO",
  FACTURA_PDF: "Factura ERP",
  CORREO: "Correo soporte",
  ACTA: "Acta de entrega",
  OTRO: "Otro documento"
};

const docTypeBadgeClasses: Record<DocumentType, string> = {
  ALBARAN: "bg-blue-50 text-blue-700 border-blue-200",
  PEDIDO: "bg-emerald-50 text-emerald-700 border-emerald-200",
  FACTURA_PDF: "bg-purple-50 text-purple-700 border-purple-200",
  CORREO: "bg-amber-50 text-amber-700 border-amber-200",
  ACTA: "bg-cyan-50 text-cyan-700 border-cyan-200",
  OTRO: "bg-slate-50 text-slate-700 border-slate-200"
};

function InvoiceDocumentsSection({
  invoiceId,
  canUpload,
  canDelete,
  onInvoiceUpdated
}: {
  invoiceId: string;
  canUpload: boolean;
  canDelete: boolean;
  onInvoiceUpdated?: (invoice: Invoice) => void;
}) {
  const { showToast } = useToast();
  const [documents, setDocuments] = useState<InvoiceDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [selectedDocType, setSelectedDocType] = useState<DocumentType>("ALBARAN");
  const [extractDoc, setExtractDoc] = useState<InvoiceDocument | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; filename: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadDocuments = useCallback(async () => {
    try {
      const data = await api.getInvoiceDocuments(invoiceId);
      setDocuments(data);
    } catch (loadErr) {
      console.error("Error al cargar documentos:", loadErr);
    } finally {
      setLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");
    try {
      const createdDoc = await api.uploadInvoiceDocument(invoiceId, file, selectedDocType);
      showToast(`Documento "${file.name}" adjuntado con éxito.`, "success");
      await loadDocuments();
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      if (
        createdDoc.extractedMetadata &&
        (createdDoc.extractedMetadata.purchaseOrderNumber ||
          createdDoc.extractedMetadata.deliveryNoteNumber ||
          createdDoc.extractedMetadata.amount)
      ) {
        showToast("¡Se detectaron datos en el soporte! Puedes autollenar el expediente.", "info");
      }
    } catch (uploadErr) {
      const msg = uploadErr instanceof Error ? uploadErr.message : "Error al subir el archivo.";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setUploading(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteDocument(deleteTarget.id);
      showToast(`Documento "${deleteTarget.filename}" eliminado.`, "info");
      await loadDocuments();
      setDeleteTarget(null);
    } catch (delErr) {
      showToast(delErr instanceof Error ? delErr.message : "Error al eliminar el documento.", "error");
    } finally {
      setDeleting(false);
    }
  }

  async function handleApplyExtraction(fields: Parameters<typeof api.applyDocumentExtraction>[1]) {
    const updated = await api.applyDocumentExtraction(invoiceId, fields);
    showToast("Datos del soporte aplicados al expediente con éxito.", "success");
    if (onInvoiceUpdated) {
      onInvoiceUpdated(updated);
    }
  }

  function formatFileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Paperclip size={16} className="text-invoice-500" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
            Documentos y Soportes Adjuntos ({documents.length})
          </h3>
        </div>
        {canUpload && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedDocType}
              onChange={(e) => setSelectedDocType(e.target.value as DocumentType)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-invoice-500"
            >
              <option value="ALBARAN">Albarán / HES</option>
              <option value="PEDIDO">Pedido / PO</option>
              <option value="FACTURA_PDF">Factura ERP</option>
              <option value="CORREO">Correo soporte</option>
              <option value="ACTA">Acta de entrega</option>
              <option value="OTRO">Otro documento</option>
            </select>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".pdf,.png,.jpg,.jpeg,.eml,.msg,.docx,.xlsx"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-invoice-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-invoice-600 disabled:opacity-60"
            >
              {uploading ? (
                <>
                  <LoaderCircle size={13} className="animate-spin" />
                  <span>Subiendo…</span>
                </>
              ) : (
                <>
                  <Upload size={13} />
                  <span>Adjuntar soporte</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-3 rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-6 text-slate-400">
          <LoaderCircle size={18} className="animate-spin text-invoice-500" />
          <span className="ml-2 text-xs">Cargando adjuntos…</span>
        </div>
      ) : documents.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 py-6 text-center">
          <FileText size={28} className="mx-auto mb-1 text-slate-300" />
          <p className="text-xs text-slate-500">No hay documentos adjuntos en este expediente.</p>
          <p className="text-[11px] text-slate-400">
            Sube albaranes, pedidos (PO) o correos para respaldar el expediente y autollenar datos.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {documents.map((doc) => {
            const badgeClass = docTypeBadgeClasses[doc.documentType] || docTypeBadgeClasses.OTRO;
            const badgeLabel = docTypeLabels[doc.documentType] || "Documento";
            const downloadUrl = api.getDocumentDownloadUrl(doc.id);
            const hasExtracted = Boolean(
              doc.extractedMetadata &&
                (doc.extractedMetadata.purchaseOrderNumber ||
                  doc.extractedMetadata.deliveryNoteNumber ||
                  doc.extractedMetadata.amount)
            );

            return (
              <div key={doc.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
                    <FileText size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-xs font-medium text-slate-800" title={doc.filename}>
                        {doc.filename}
                      </span>
                      <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${badgeClass}`}>
                        {badgeLabel}
                      </span>
                      {hasExtracted && (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                          <Sparkles size={10} /> Auto-detectado
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                      <span>{formatFileSize(doc.size)}</span>
                      <span>•</span>
                      <span>{doc.uploadedBy}</span>
                      <span>•</span>
                      <span>{formatDate(doc.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {hasExtracted && canUpload && (
                    <button
                      type="button"
                      onClick={() => setExtractDoc(doc)}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                      title="Ver y aplicar campos extraídos"
                    >
                      <Sparkles size={12} />
                      <span>Autollenar</span>
                    </button>
                  )}
                  <a
                    href={downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    title="Ver documento en nueva pestaña"
                  >
                    <ExternalLink size={12} />
                    <span>Ver</span>
                  </a>
                  <a
                    href={downloadUrl}
                    download={doc.filename}
                    className="rounded-md border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                    title="Descargar archivo"
                  >
                    <Download size={13} />
                  </a>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ id: doc.id, filename: doc.filename })}
                      className="rounded-md border border-rose-100 p-1 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                      title="Eliminar documento"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Eliminar documento adjunto"
          message={`¿Estás seguro de que deseas eliminar permanentemente el documento "${deleteTarget.filename}"? Esta acción se registrará en la auditoría del expediente.`}
          confirmLabel="Eliminar archivo"
          loading={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {extractDoc && (
        <ApplyExtractionModal
          document={extractDoc}
          onClose={() => setExtractDoc(null)}
          onApply={handleApplyExtraction}
        />
      )}
    </div>
  );
}
