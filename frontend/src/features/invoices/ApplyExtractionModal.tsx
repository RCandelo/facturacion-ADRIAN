import { useState } from "react";
import { Check, LoaderCircle, Sparkles } from "lucide-react";
import type { InvoiceDocument } from "../../api";
import { formatMoney } from "./presentation";
import { ModalShell } from "../../components/common";

interface ApplyExtractionModalProps {
  document: InvoiceDocument;
  onClose: () => void;
  onApply: (fields: {
    purchaseOrderNumber?: string;
    deliveryNoteNumber?: string;
    amount?: number;
    currency?: string;
    receptionDate?: string;
  }) => Promise<void>;
}

export function ApplyExtractionModal({
  document,
  onClose,
  onApply
}: ApplyExtractionModalProps) {
  const meta = document.extractedMetadata || {};
  const [applyPO, setApplyPO] = useState(Boolean(meta.purchaseOrderNumber));
  const [applyDN, setApplyDN] = useState(Boolean(meta.deliveryNoteNumber));
  const [applyAmount, setApplyAmount] = useState(Boolean(meta.amount));
  const [applyDate, setApplyDate] = useState(Boolean(meta.receptionDate));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const confidencePct = Math.round((document.ocrConfidenceScore ?? 0.8) * 100);

  async function handleApply() {
    setLoading(true);
    setError("");
    try {
      await onApply({
        purchaseOrderNumber: applyPO ? meta.purchaseOrderNumber : undefined,
        deliveryNoteNumber: applyDN ? meta.deliveryNoteNumber : undefined,
        amount: applyAmount ? meta.amount : undefined,
        currency: applyAmount ? meta.currency : undefined,
        receptionDate: applyDate ? meta.receptionDate : undefined
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al aplicar los datos.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalShell
      title="Datos extraídos del soporte (Asistente PDF)"
      subtitle={`Archivo: ${document.filename}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-lg bg-emerald-50 border border-emerald-100 p-3 text-xs">
          <div className="flex items-center gap-2 text-emerald-800 font-medium">
            <Sparkles size={16} className="text-emerald-600" />
            <span>Extracción digital automática completada</span>
          </div>
          <span className="rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
            {confidencePct}% confianza
          </span>
        </div>

        <p className="text-xs text-slate-500">
          Selecciona los campos detectados que deseas aplicar a la ficha del expediente:
        </p>

        <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-xs">
          {meta.purchaseOrderNumber && (
            <label className="flex items-center justify-between p-2 rounded hover:bg-slate-50 cursor-pointer">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={applyPO}
                  onChange={(e) => setApplyPO(e.target.checked)}
                  className="rounded text-invoice-500 focus:ring-invoice-500"
                />
                <span className="text-slate-600 font-medium">Pedido (PO):</span>
              </div>
              <span className="font-mono font-semibold text-slate-800">{meta.purchaseOrderNumber}</span>
            </label>
          )}

          {meta.deliveryNoteNumber && (
            <label className="flex items-center justify-between p-2 rounded hover:bg-slate-50 cursor-pointer border-t border-slate-100">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={applyDN}
                  onChange={(e) => setApplyDN(e.target.checked)}
                  className="rounded text-invoice-500 focus:ring-invoice-500"
                />
                <span className="text-slate-600 font-medium">Albarán / HES:</span>
              </div>
              <span className="font-mono font-semibold text-slate-800">{meta.deliveryNoteNumber}</span>
            </label>
          )}

          {meta.amount && (
            <label className="flex items-center justify-between p-2 rounded hover:bg-slate-50 cursor-pointer border-t border-slate-100">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={applyAmount}
                  onChange={(e) => setApplyAmount(e.target.checked)}
                  className="rounded text-invoice-500 focus:ring-invoice-500"
                />
                <span className="text-slate-600 font-medium">Importe detectado:</span>
              </div>
              <span className="font-semibold text-emerald-700">
                {formatMoney(meta.amount, meta.currency || "EUR")}
              </span>
            </label>
          )}

          {meta.receptionDate && (
            <label className="flex items-center justify-between p-2 rounded hover:bg-slate-50 cursor-pointer border-t border-slate-100">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={applyDate}
                  onChange={(e) => setApplyDate(e.target.checked)}
                  className="rounded text-invoice-500 focus:ring-invoice-500"
                />
                <span className="text-slate-600 font-medium">Fecha detectada:</span>
              </div>
              <span className="text-slate-800">{meta.receptionDate}</span>
            </label>
          )}

          {!meta.purchaseOrderNumber && !meta.deliveryNoteNumber && !meta.amount && (
            <p className="py-4 text-center text-slate-400">
              No se detectaron campos de facturación con alta fidelidad en este documento.
            </p>
          )}
        </div>

        {meta.textSnippet && (
          <div className="rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-500 border border-slate-200">
            <span className="font-medium text-slate-700 block mb-1">Fragmento de texto leído:</span>
            <p className="italic font-mono truncate">{meta.textSnippet}</p>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={loading || (!applyPO && !applyDN && !applyAmount && !applyDate)}
            onClick={() => void handleApply()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-invoice-500 px-4 py-2 text-xs font-semibold text-white hover:bg-invoice-600 disabled:opacity-50"
          >
            {loading ? <LoaderCircle size={13} className="animate-spin" /> : <Check size={14} />}
            <span>Aplicar al expediente</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
