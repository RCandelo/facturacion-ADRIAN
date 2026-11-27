import { useState } from "react";
import { CheckCircle2, Coins, Shield, Sliders, Terminal, Save } from "lucide-react";
import type { AuthenticatedUser } from "../auth/roles";
import { roleNames } from "../auth/roles";
import { getGlobalCurrency, setGlobalCurrency, formatMoney } from "../features/invoices/presentation";
import { useToast } from "../components/common/Toast";

interface SettingsPageProps {
  currentUser: AuthenticatedUser;
}

export function SettingsPage({ currentUser }: SettingsPageProps) {
  const { showToast } = useToast();
  const [currency, setCurrency] = useState(getGlobalCurrency());
  const [saving, setSaving] = useState(false);

  const currencyOptions = [
    { code: "USD", symbol: "$", label: "USD ($ - Dólar estadounidense)", tag: "Predeterminada" },
    { code: "EUR", symbol: "€", label: "EUR (€ - Euro)", tag: "" },
    { code: "COP", symbol: "$", label: "COP ($ - Peso colombiano)", tag: "" },
    { code: "MXN", symbol: "$", label: "MXN ($ - Peso mexicano)", tag: "" },
    { code: "GBP", symbol: "£", label: "GBP (£ - Libra esterlina)", tag: "" }
  ];

  function handleSaveCurrency() {
    setSaving(true);
    setGlobalCurrency(currency);
    setTimeout(() => {
      setSaving(false);
      showToast(`Moneda predeterminada actualizada a ${currency} correctamente.`, "success");
    }, 250);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.035em] text-slate-900 sm:text-[30px]">
          Configuración del Sistema
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Parámetros operativos de la plataforma SGTF, moneda por defecto, reglas de negocio y entorno.
        </p>
      </div>

      {/* SECCIÓN DE CONFIGURACIÓN DE MONEDA */}
      <div className="rounded-xl border border-invoice-200/80 bg-gradient-to-r from-orange-50/40 to-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] md:p-6">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-invoice-500 p-2 text-white shadow-sm">
            <Coins size={20} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Moneda Predeterminada del Sistema</h2>
            <p className="text-xs text-slate-500">
              Selecciona la moneda principal asignada por defecto a las nuevas prefacturas y reportes.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 md:items-center">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Tipo de moneda por defecto
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-invoice-500 focus:ring-2 focus:ring-orange-100"
            >
              {currencyOptions.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label} {opt.tag ? `[${opt.tag}]` : ""}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] text-slate-400">
              Valor actual del sistema: <span className="font-semibold text-slate-700">{currency}</span>
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Vista previa de formateo
            </div>
            <div className="mt-1 text-xl font-bold text-slate-900">
              {formatMoney(25450.5, currency)}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              Ejemplo de cálculo en {currency} aplicado a importes y totales.
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end border-t border-slate-100 pt-3">
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveCurrency}
            className="inline-flex items-center gap-2 rounded-lg bg-invoice-500 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-invoice-600 disabled:opacity-60 transition"
          >
            <Save size={14} />
            <span>{saving ? "Guardando…" : "Guardar preferencia de moneda"}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Shield size={18} className="text-invoice-500" />
            <span>Perfil y Sesión Actual</span>
          </div>
          <div className="mt-4 space-y-3 text-xs">
            <div className="flex justify-between border-b border-slate-100 py-2">
              <span className="text-slate-400">Usuario</span>
              <span className="font-medium text-slate-800">{currentUser.email}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 py-2">
              <span className="text-slate-400">Roles Asignados</span>
              <span className="font-medium text-slate-800">
                {currentUser.roles.map((r) => roleNames[r]).join(", ")}
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-100 py-2">
              <span className="text-slate-400">Duración Máxima de Sesión</span>
              <span className="font-medium text-slate-800">8 Horas (JWT HttpOnly)</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-400">Política de Cookies</span>
              <span className="font-medium text-emerald-700">SameSite Strict · HttpOnly</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Sliders size={18} className="text-blue-500" />
            <span>Reglas de Negocio de Facturación</span>
          </div>
          <div className="mt-4 space-y-3 text-xs">
            <div className="flex justify-between border-b border-slate-100 py-2">
              <span className="text-slate-400">SLA Finanzas Objetivo</span>
              <span className="font-medium text-slate-800">48 Horas</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 py-2">
              <span className="text-slate-400">Requerir Motivo en Rechazo</span>
              <span className="font-medium text-emerald-700">Obligatorio (100% auditado)</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 py-2">
              <span className="text-slate-400">Formato Código Expediente</span>
              <span className="font-medium font-mono text-slate-800">EXP-AAAA-NNNNN</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-400">Tamaño Máximo de Adjunto</span>
              <span className="font-medium text-slate-800">25 MB por archivo</span>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <Terminal size={18} className="text-slate-600" />
          <span>Información de la Infraestructura</span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-[10px] text-slate-400 uppercase font-medium">Motor de Base de Datos</div>
            <div className="mt-1 font-semibold text-slate-800 flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-emerald-600" /> PostgreSQL 16 (Neon Cloud)
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-[10px] text-slate-400 uppercase font-medium">Almacenamiento de Soportes</div>
            <div className="mt-1 font-semibold text-slate-800 flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-emerald-600" /> Storage Local Modular
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-[10px] text-slate-400 uppercase font-medium">Versión de la Plataforma</div>
            <div className="mt-1 font-semibold text-slate-800">SGTF v0.2.0 (Modular)</div>
          </div>
        </div>
      </div>
    </div>
  );
}
