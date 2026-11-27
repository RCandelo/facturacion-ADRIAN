import { AlertTriangle, LoaderCircle } from "lucide-react";
import { ModalShell } from "../common";

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmModal({
  title,
  message,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  isDestructive = true,
  loading = false,
  onConfirm,
  onCancel
}: ConfirmModalProps) {
  return (
    <ModalShell title={title} subtitle="Confirmación de seguridad requerida" onClose={onCancel}>
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg bg-amber-50/70 p-3 text-xs text-amber-800">
          <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{message}</p>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void onConfirm()}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition disabled:opacity-60 ${
              isDestructive
                ? "bg-rose-600 hover:bg-rose-700"
                : "bg-invoice-500 hover:bg-invoice-600"
            }`}
          >
            {loading && <LoaderCircle size={13} className="animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
