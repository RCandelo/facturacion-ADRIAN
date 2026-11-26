import { Router } from "express";
import { appRoles } from "../domain/access.js";
import { requireAuth, requireRoles } from "../auth/auth.middleware.js";
import { pool } from "../db/pool.js";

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
