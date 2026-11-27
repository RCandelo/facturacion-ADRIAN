import { pool } from "../db/pool.js";

export type SLASeverity = "CRITICAL" | "HIGH" | "MEDIUM";

export interface SLAAlertItem {
  id: string;
  invoiceId: string;
  code: string;
  projectName: string;
  clientName: string;
  status: string;
  amount: number;
  currency: string;
  hoursElapsed: number;
  slaTargetHours: number;
  severity: SLASeverity;
  message: string;
  updatedAt: string;
}

export async function calculateSLAAlerts(): Promise<SLAAlertItem[]> {
  const { rows } = await pool.query(`
    SELECT
      id,
      code,
      project_name AS "projectName",
      client_name AS "clientName",
      status,
      amount::float AS amount,
      currency,
      ROUND(EXTRACT(EPOCH FROM (NOW() - updated_at)) / 3600)::int AS "hoursElapsed",
      updated_at AS "updatedAt"
    FROM invoice_records
    WHERE status NOT IN ('CLOSED', 'CANCELLED', 'INVOICED', 'FILED')
    ORDER BY updated_at ASC
  `);

  const alerts: SLAAlertItem[] = [];

  for (const row of rows) {
    const elapsed = Number(row.hoursElapsed);
    let targetHours = 48;
    let severity: SLASeverity | null = null;
    let message = "";

    if (row.status === "SENT_TO_FINANCE" || row.status === "IN_BILLING") {
      targetHours = 48;
      if (elapsed > 48) {
        severity = elapsed > 96 ? "CRITICAL" : "HIGH";
        message = `Superó el SLA de Finanzas de 48h (lleva ${elapsed}h esperando factura/radicado).`;
      }
    } else if (row.status === "FINANCE_REJECTED") {
      targetHours = 24;
      if (elapsed > 24) {
        severity = elapsed > 48 ? "CRITICAL" : "HIGH";
        message = `Expediente devuelto por Finanzas hace ${elapsed}h sin subsanación por JP.`;
      }
    } else if (row.status === "SENT_TO_CLIENT" || row.status === "PENDING_SUPPORTS") {
      targetHours = 120; // 5 days
      if (elapsed > 120) {
        severity = elapsed > 240 ? "HIGH" : "MEDIUM";
        message = `Lleva ${Math.round(elapsed / 24)} días esperando orden de compra o albarán del cliente.`;
      }
    } else if (row.status === "IN_REVIEW") {
      targetHours = 72; // 3 days
      if (elapsed > 72) {
        severity = "MEDIUM";
        message = `Lleva ${Math.round(elapsed / 24)} días en revisión interna antes de enviar a Finanzas.`;
      }
    }

    if (severity) {
      alerts.push({
        id: `sla-${row.id}`,
        invoiceId: row.id,
        code: row.code,
        projectName: row.projectName,
        clientName: row.clientName,
        status: row.status,
        amount: row.amount,
        currency: row.currency,
        hoursElapsed: elapsed,
        slaTargetHours: targetHours,
        severity,
        message,
        updatedAt: row.updatedAt
      });
    }
  }

  // Sort by severity (CRITICAL first, then HIGH, then MEDIUM) and then by hoursElapsed descending
  const severityWeight: Record<SLASeverity, number> = {
    CRITICAL: 3,
    HIGH: 2,
    MEDIUM: 1
  };

  return alerts.sort((a, b) => {
    const diff = severityWeight[b.severity] - severityWeight[a.severity];
    if (diff !== 0) return diff;
    return b.hoursElapsed - a.hoursElapsed;
  });
}
