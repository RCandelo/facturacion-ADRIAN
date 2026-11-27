import { useMemo, useState } from "react";
import { ArrowRight, BriefcaseBusiness, Search } from "lucide-react";
import type { Invoice } from "../api";
import { formatMoney } from "../features/invoices/presentation";
import type { AppPage } from "../types/navigation";

interface ProjectsPageProps {
  invoices: Invoice[];
  onNavigateToInvoices: (searchQuery: string) => void;
  onNavigate: (page: AppPage) => void;
}

export function ProjectsPage({ invoices, onNavigateToInvoices }: ProjectsPageProps) {
  const [search, setSearch] = useState("");

  const projects = useMemo(() => {
    const map = new Map<string, {
      name: string;
      clientName: string;
      totalAmount: number;
      billedAmount: number;
      pendingAmount: number;
      count: number;
      statuses: Set<string>;
    }>();

    for (const inv of invoices) {
      const key = inv.projectName || "Sin proyecto";
      const existing = map.get(key) || {
        name: key,
        clientName: inv.clientName || "—",
        totalAmount: 0,
        billedAmount: 0,
        pendingAmount: 0,
        count: 0,
        statuses: new Set<string>()
      };

      existing.count += 1;
      existing.totalAmount += inv.amount;
      existing.statuses.add(inv.status);

      if (inv.status === "INVOICED" || inv.status === "FILED" || inv.status === "CLOSED") {
        existing.billedAmount += inv.amount;
      } else if (inv.status !== "CANCELLED") {
        existing.pendingAmount += inv.amount;
      }

      map.set(key, existing);
    }

    return Array.from(map.values());
  }, [invoices]);

  const filtered = projects.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.clientName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-[26px] font-semibold tracking-[-0.035em] text-slate-900 sm:text-[30px]">
              Proyectos
            </h1>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {projects.length} proyectos registrados
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Control de centros de coste, volúmenes de facturación y expedientes agrupados por proyecto.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-400">
            <Search size={15} />
            <input
              type="text"
              placeholder="Buscar proyecto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-48 bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400 sm:w-64"
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((proj) => (
          <div
            key={proj.name}
            className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition hover:border-slate-300"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="rounded-lg bg-orange-50 p-2 text-invoice-500">
                  <BriefcaseBusiness size={20} />
                </div>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  {proj.count} {proj.count === 1 ? "expediente" : "expedientes"}
                </span>
              </div>

              <h3 className="mt-3 truncate text-sm font-semibold text-slate-800" title={proj.name}>
                {proj.name}
              </h3>
              <p className="truncate text-xs text-slate-400" title={proj.clientName}>
                Cliente: {proj.clientName}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 text-xs">
                <div>
                  <span className="block text-[10px] font-medium text-slate-400 uppercase">Facturado</span>
                  <span className="font-semibold text-emerald-700">{formatMoney(proj.billedAmount)}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-medium text-slate-400 uppercase">En curso</span>
                  <span className="font-semibold text-amber-700">{formatMoney(proj.pendingAmount)}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-3">
              <button
                onClick={() => onNavigateToInvoices(proj.name)}
                className="inline-flex w-full items-center justify-between text-xs font-semibold text-invoice-600 hover:text-invoice-700"
              >
                <span>Ver expedientes de este proyecto</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white py-12 text-center">
          <BriefcaseBusiness size={32} className="mx-auto mb-2 text-slate-300" />
          <p className="text-sm font-medium text-slate-600">No se encontraron proyectos</p>
          <p className="text-xs text-slate-400">Intenta con otro término de búsqueda o crea una prefactura.</p>
        </div>
      )}
    </div>
  );
}
