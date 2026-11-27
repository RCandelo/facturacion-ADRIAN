import { Router } from "express";
import { appRoles } from "../domain/access.js";
import { requireAuth, requireRoles } from "../auth/auth.middleware.js";
import { pool } from "../db/pool.js";
import { calculateSLAAlerts } from "../services/sla.service.js";

export const dashboardRouter = Router();

dashboardRouter.get("/health", async (_request, response) => {
  await pool.query("SELECT 1");
  response.json({ success: true, data: { status: "ok", database: "connected" } });
});

dashboardRouter.get("/dashboard/metrics", requireAuth, requireRoles(...appRoles), async (_request, response) => {
  const { rows } = await pool.query(`
    SELECT
      COUNT(*) FILTER (WHERE status NOT IN ('CLOSED', 'CANCELLED'))::int AS active,
      COUNT(*) FILTER (WHERE status IN ('SENT_TO_FINANCE', 'IN_BILLING'))::int AS finance_queue,
      COALESCE(SUM(amount) FILTER (WHERE status IN ('INVOICED', 'FILED', 'CLOSED')
        AND date_trunc('month', updated_at) = date_trunc('month', CURRENT_DATE)), 0)::float AS billed_this_month,
      COUNT(*) FILTER (WHERE status = 'FINANCE_REJECTED')::int AS needs_attention,
      COUNT(*) FILTER (WHERE status = 'FILED')::int AS filed,
      COUNT(*) FILTER (WHERE status = 'IN_REVIEW')::int AS in_review
    FROM invoice_records
  `);
  response.json({ success: true, data: rows[0] });
});

// SLA Alerts monitor endpoint (ARQUITECTURA_TECNICA.md sección 4.1)
dashboardRouter.get("/dashboard/alerts", requireAuth, requireRoles(...appRoles), async (_request, response) => {
  try {
    const alerts = await calculateSLAAlerts();
    response.json({ success: true, data: alerts });
  } catch (error) {
    console.error("Error al calcular alertas de SLA:", error);
    response.status(500).json({ success: false, message: "No se pudieron obtener las alertas de SLA.", errorCode: "SLA_CALCULATION_ERROR" });
  }
});

// Advanced CSV Export endpoint for Finance & PMO
dashboardRouter.get("/reports/export-csv", requireAuth, requireRoles(...appRoles), async (request, response) => {
  try {
    const status = typeof request.query.status === "string" ? request.query.status.trim() : "";
    const client = typeof request.query.client === "string" ? request.query.client.trim() : "";
    const dateFrom = typeof request.query.dateFrom === "string" ? request.query.dateFrom.trim() : "";
    const dateTo = typeof request.query.dateTo === "string" ? request.query.dateTo.trim() : "";

    const conditions: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (status && status !== "ALL") {
      if (status === "FINANCE") {
        conditions.push(`status IN ('SENT_TO_FINANCE', 'IN_BILLING')`);
      } else {
        conditions.push(`status = $${idx++}`);
        values.push(status);
      }
    }

    if (client) {
      conditions.push(`client_name ILIKE '%' || $${idx++} || '%'`);
      values.push(client);
    }

    if (dateFrom) {
      conditions.push(`created_at >= $${idx++}`);
      values.push(`${dateFrom} 00:00:00`);
    }

    if (dateTo) {
      conditions.push(`created_at <= $${idx++}`);
      values.push(`${dateTo} 23:59:59`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const sql = `SELECT * FROM invoice_records ${whereClause} ORDER BY created_at DESC`;
    const { rows } = await pool.query(sql, values);

    const headers = [
      "Código",
      "Cliente",
      "Proyecto",
      "Importe",
      "Moneda",
      "Estado",
      "Pedido_PO",
      "Albarán_HES",
      "Proveedor",
      "Zona",
      "Mes_Servicio",
      "Factura_ERP",
      "Fecha_Factura",
      "Radicado",
      "Fecha_Radicado",
      "Fecha_Creacion"
    ];

    const csvRows = rows.map((r) => [
      r.code,
      `"${String(r.client_name || '').replace(/"/g, '""')}"`,
      `"${String(r.project_name || '').replace(/"/g, '""')}"`,
      Number(r.amount).toFixed(2),
      r.currency,
      r.status,
      r.purchase_order_number || "",
      r.delivery_note_number || "",
      `"${String(r.supplier || '').replace(/"/g, '""')}"`,
      r.zone || "",
      r.service_month || "",
      r.invoice_number || "",
      r.invoice_date ? new Date(r.invoice_date).toISOString().split("T")[0] : "",
      r.tracking_number || "",
      r.filed_date ? new Date(r.filed_date).toISOString().split("T")[0] : "",
      new Date(r.created_at).toISOString().split("T")[0]
    ]);

    // UTF-8 BOM (\uFEFF) ensures Excel opens special characters (tildes, ñ) accurately
    const csvContent = "\uFEFF" + [headers.join(";"), ...csvRows.map((r) => r.join(";"))].join("\r\n");

    const filename = `SGTF_Reporte_Finanzas_${new Date().toISOString().split("T")[0]}.csv`;
    response.setHeader("Content-Type", "text/csv; charset=utf-8");
    response.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    response.send(csvContent);
  } catch (error) {
    console.error("Error al exportar reporte CSV:", error);
    response.status(500).json({ success: false, message: "Error al generar la exportación.", errorCode: "EXPORT_ERROR" });
  }
});
