import type { ReactNode } from "react";
import { X } from "lucide-react";
import type { InvoiceStatus } from "../api";
import { statusClassName, statusNames } from "../features/invoices/presentation";

export function NavItem({ icon, label, active = false, count, onClick, disabled = false, href }: {
  icon: ReactNode;
  label: string;
  active?: boolean;
  count?: number;
  onClick?: () => void;
  disabled?: boolean;
  href?: string;
}) {
  return (
    <a
      href={href || "#"}
      onClick={(e) => {
        if (disabled) {
          e.preventDefault();
          return;
        }
        if (onClick) {
          e.preventDefault();
          onClick();
        }
      }}
      title={disabled ? "Disponible en una próxima iteración" : undefined}
      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs transition ${
        active ? "bg-white/10 font-medium text-white" : "text-slate-400 hover:bg-white/[0.06] hover:text-slate-200"
      } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
    >
      <span className={active ? "text-invoice-500" : ""}>{icon}</span>
      <span className="flex-1">{label}</span>
      {count !== undefined && count > 0 && (
        <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300">{count}</span>
      )}
    </a>
  );
}

export function MetricCard({ title, value, detail, icon, tone }: {
  title: string;
  value?: string | number;
  detail: string;
  icon: ReactNode;
  tone: "blue" | "amber" | "green" | "red";
}) {
  const tones = { blue: "bg-blue-50 text-blue-600", amber: "bg-amber-50 text-amber-600", green: "bg-emerald-50 text-emerald-600", red: "bg-rose-50 text-rose-600" };
  return <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
    <div className="flex items-center justify-between"><span className="text-xs font-medium text-slate-500">{title}</span><span className={`grid h-8 w-8 place-items-center rounded-lg ${tones[tone]}`}>{icon}</span></div>
    <div className="mt-4 min-h-8"><span className="text-[25px] font-semibold leading-none tracking-[-0.04em] text-[#172332]">{value ?? <span className="inline-block h-6 w-16 animate-pulse rounded bg-slate-100" />}</span></div>
    <div className="mt-2 text-[11px] text-slate-400">{detail}</div>
  </div>;
}

export function FlowCard({ label, value, tint }: { label: string; value?: number; tint: string }) {
  return <div className="rounded-lg border border-slate-100 p-3.5"><div className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${tint}`} /><span className="text-[11px] text-slate-500">{label}</span></div><div className="mt-2.5 text-xl font-semibold tracking-tight text-slate-800">{value ?? "—"}</div></div>;
}

export function FilterTab({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return <button onClick={onClick} className={`relative whitespace-nowrap px-3 py-3.5 text-[11px] transition ${active ? "font-semibold text-[#263d55]" : "text-slate-500 hover:text-slate-800"}`}>
    {label}{active && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-t bg-invoice-500" />}
  </button>;
}

export function StatusPill({ status }: { status: InvoiceStatus }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-medium ${statusClassName(status)}`}><span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />{statusNames[status]}</span>;
}

export function Field({ label, name, type = "text", placeholder, required, min, step }: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  min?: string;
  step?: string;
}) {
  return <label className="block"><span className="mb-1.5 block text-[11px] font-medium text-slate-600">{label}</span><input name={name} type={type} placeholder={placeholder} required={required} min={min} step={step} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none transition placeholder:text-slate-400 focus:border-invoice-500 focus:ring-2 focus:ring-invoice-50" /></label>;
}

export function Detail({ label, value }: { label: string; value: string }) {
  return <div><div className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">{label}</div><div className="text-xs font-medium text-slate-700">{value}</div></div>;
}

export function ModalShell({ title, subtitle, onClose, children }: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-3 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[92vh] w-full max-w-[560px] overflow-y-auto rounded-xl bg-white shadow-2xl">
      <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-800">{title}</h2><p className="mt-1 text-[11px] text-slate-500">{subtitle}</p></div><button onClick={onClose} aria-label="Cerrar" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={17} /></button></div>
      <div className="p-5">{children}</div>
    </div>
  </div>;
}
