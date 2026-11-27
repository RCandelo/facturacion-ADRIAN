import { useState, useEffect, useRef } from "react";
import {
  Bell, Check, CheckCircle2, Clock3, AlertTriangle, FileText, X
} from "lucide-react";
import { api, type SLAAlertItem } from "../../api";

interface NotificationItem {
  id: string;
  invoiceId: string;
  title: string;
  description: string;
  type: "SLA" | "REJECTION" | "INFO";
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  timeLabel: string;
  read: boolean;
}

interface NotificationDropdownProps {
  onOpenInvoiceById?: (invoiceId: string) => void;
}

export function NotificationDropdown({ onOpenInvoiceById }: NotificationDropdownProps) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadNotifications() {
      try {
        const slaAlerts: SLAAlertItem[] = await api.getSLAAlerts();
        const items: NotificationItem[] = slaAlerts.map((alert) => ({
          id: alert.id,
          invoiceId: alert.invoiceId,
          title: `${alert.code}: Alerta de SLA`,
          description: alert.message,
          type: alert.status === "FINANCE_REJECTED" ? "REJECTION" : "SLA",
          severity: alert.severity,
          timeLabel: `Hace ${alert.hoursElapsed}h`,
          read: false
        }));
        setNotifications(items);
      } catch (err) {
        console.error("Error al cargar notificaciones:", err);
      } finally {
        setLoading(false);
      }
    }

    void loadNotifications();
    const interval = setInterval(() => void loadNotifications(), 60000);
    return () => clearInterval(interval);
  }, []);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleItemClick = (item: NotificationItem) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
    );
    setOpen(false);
    if (onOpenInvoiceById) {
      onOpenInvoiceById(item.invoiceId);
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Abrir centro de notificaciones"
        title="Centro de notificaciones"
        className={`relative rounded-lg p-2.5 transition ${
          open ? "bg-slate-100 text-slate-800" : "text-slate-500 hover:bg-slate-100"
        }`}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-invoice-500 px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden animate-in fade-in-50 zoom-in-95">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 bg-slate-50/70">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-800">Notificaciones y Alertas</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-invoice-600">
                  {unreadCount} nuevas
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
                  title="Marcar todas como leídas"
                >
                  <Check size={13} />
                  <span>Leídas</span>
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Cargando notificaciones...
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-8 px-4 text-center">
                <CheckCircle2 size={28} className="mx-auto mb-2 text-emerald-500" />
                <p className="text-xs font-semibold text-slate-700">¡Todo está al día!</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  No tienes alertas pendientes de SLA ni expedientes devueltos.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const iconColor =
                  item.severity === "CRITICAL"
                    ? "text-rose-600 bg-rose-50 border-rose-100"
                    : item.severity === "HIGH"
                    ? "text-amber-600 bg-amber-50 border-amber-100"
                    : "text-blue-600 bg-blue-50 border-blue-100";

                return (
                  <div
                    key={item.id}
                    onClick={() => handleItemClick(item)}
                    className={`flex items-start gap-3 p-3.5 cursor-pointer transition ${
                      item.read
                        ? "bg-white hover:bg-slate-50/80 opacity-70"
                        : "bg-orange-50/20 hover:bg-orange-50/40"
                    }`}
                  >
                    <div className={`rounded-lg border p-1.5 shrink-0 mt-0.5 ${iconColor}`}>
                      {item.type === "REJECTION" ? (
                        <AlertTriangle size={15} />
                      ) : item.type === "SLA" ? (
                        <Clock3 size={15} />
                      ) : (
                        <FileText size={15} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-slate-800">
                          {item.title}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {item.timeLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-600 leading-snug">
                        {item.description}
                      </p>
                      <span className="mt-1.5 inline-block text-[10px] font-medium text-invoice-600">
                        Ver expediente →
                      </span>
                    </div>

                    {!item.read && (
                      <span className="h-2 w-2 rounded-full bg-invoice-500 shrink-0 mt-1.5" />
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="border-t border-slate-100 bg-slate-50/50 p-2 text-center">
            <span className="text-[10px] text-slate-400">
              Notificaciones basadas en el estado operativo del sistema
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
