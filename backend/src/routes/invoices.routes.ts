import { Router } from "express";
import { requireAuth, requireRoles } from "../auth/auth.middleware.js";
import { appRoles, canChangeInvoiceStatus } from "../domain/access.js";
import { pool } from "../db/pool.js";
import {
  canTransition,
  createInvoiceSchema,
  financeRegistrationSchema,
  isCompleteForFinance,
  isInvoiceStatus,
  rowToInvoice,
  transitionSchema
} from "../domain/invoice.js";

export const invoicesRouter = Router();

invoicesRouter.use(requireAuth);

invoicesRouter.get("/", requireRoles(...appRoles), async (request, response) => {
  const status = typeof request.query.status === "string" ? request.query.status : undefined;
  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const limit = Math.min(Math.max(Number(request.query.limit) || 100, 1), 200);
  if (status && !isInvoiceStatus(status)) {
    response.status(400).json({ success: false, message: "El estado indicado no es válido.", errorCode: "INVALID_STATUS" });
    return;
  }
  const { rows } = await pool.query(
    `SELECT * FROM invoice_records
     WHERE ($1::text IS NULL OR status = $1)
       AND ($2 = '' OR code ILIKE '%' || $2 || '%' OR project_name ILIKE '%' || $2 || '%'
         OR client_name ILIKE '%' || $2 || '%')
     ORDER BY created_at DESC LIMIT $3`,
    [status ?? null, search, limit]
  );
  response.json({ success: true, data: rows.map(rowToInvoice) });
});

invoicesRouter.get("/:id", requireRoles(...appRoles), async (request, response) => {
  const { rows } = await pool.query("SELECT * FROM invoice_records WHERE id = $1", [request.params.id]);
  if (!rows[0]) {
    response.status(404).json({ success: false, message: "No se encontró el expediente.", errorCode: "INVOICE_NOT_FOUND" });
    return;
  }
  const audit = await pool.query(
    `SELECT id, action, previous_state AS "previousState", new_state AS "newState",
            details, created_at AS "createdAt"
     FROM audit_logs WHERE invoice_record_id = $1 ORDER BY created_at DESC`,
    [request.params.id]
  );
  response.json({ success: true, data: { ...rowToInvoice(rows[0]), history: audit.rows } });
});

invoicesRouter.post("/", requireRoles("JP", "ADMIN"), async (request, response) => {
  const parsed = createInvoiceSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ success: false, message: "Revisa los datos obligatorios del expediente.", errorCode: "VALIDATION_ERROR", details: parsed.error.issues });
    return;
  }
  const creatorEmail = request.authUser?.email;
  if (!creatorEmail) {
    response.status(401).json({ success: false, message: "Inicia sesión para continuar.", errorCode: "UNAUTHENTICATED" });
    return;
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const code = await client.query(
      "SELECT 'EXP-' || EXTRACT(YEAR FROM CURRENT_DATE)::text || '-' || LPAD(nextval('invoice_code_seq')::text, 5, '0') AS code"
    );
    const values = parsed.data;
    const { rows } = await client.query(
      `INSERT INTO invoice_records
        (code, project_name, client_name, purchase_order_number, delivery_note_number,
         amount, currency, supplier, work_description, zone, service_month, concept, created_by)
       VALUES ($1, $2, $3, NULLIF($4, ''), NULLIF($5, ''), $6, $7, $8, $9, NULLIF($10, ''),
         NULLIF($11, ''), NULLIF($12, ''), $13)
       RETURNING *`,
      [code.rows[0].code, values.projectName, values.clientName, values.purchaseOrderNumber,
        values.deliveryNoteNumber, values.amount, values.currency, values.supplier,
        values.workDescription, values.zone, values.serviceMonth, values.concept, creatorEmail]
    );
    await client.query(
      "INSERT INTO audit_logs (invoice_record_id, action, new_state, details) VALUES ($1, 'CREATED', 'DRAFT', $2)",
      [rows[0].id, JSON.stringify({ code: code.rows[0].code })]
    );
    await client.query("COMMIT");
    response.status(201).json({ success: true, data: rowToInvoice(rows[0]), message: "Borrador creado." });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

invoicesRouter.post("/:id/transition", async (request, response) => {
  const parsed = transitionSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ success: false, message: "La transición indicada no es válida.", errorCode: "VALIDATION_ERROR", details: parsed.error.issues });
    return;
  }
  const { targetStatus, reason } = parsed.data;
  if (!request.authUser || !canChangeInvoiceStatus(request.authUser.roles, targetStatus)) {
    response.status(403).json({ success: false, message: "No tienes permisos para realizar esta transición.", errorCode: "FORBIDDEN" });
    return;
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query("SELECT * FROM invoice_records WHERE id = $1 FOR UPDATE", [request.params.id]);
    const invoice = rows[0];
    if (!invoice) {
      await client.query("ROLLBACK");
      response.status(404).json({ success: false, message: "No se encontró el expediente.", errorCode: "INVOICE_NOT_FOUND" });
      return;
    }
    if (!canTransition(invoice.status, targetStatus)) {
      await client.query("ROLLBACK");
      response.status(409).json({ success: false, message: `No se puede pasar de ${invoice.status} a ${targetStatus}.`, errorCode: "INVALID_STATE_TRANSITION" });
      return;
    }
    if (targetStatus === "SENT_TO_FINANCE") {
      if (!isCompleteForFinance(invoice)) {
        await client.query("ROLLBACK");
        response.status(422).json({ success: false, message: "Completa pedido, albarán, proveedor, descripción e importe antes de enviar a Finanzas.", errorCode: "INVOICE_INCOMPLETE" });
        return;
      }
    }
    if (targetStatus === "FINANCE_REJECTED" && !reason) {
      await client.query("ROLLBACK");
      response.status(422).json({ success: false, message: "Indica el motivo del rechazo.", errorCode: "REJECTION_REASON_REQUIRED" });
      return;
    }
    const updated = await client.query(
      "UPDATE invoice_records SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *",
      [invoice.id, targetStatus]
    );
    await client.query(
      `INSERT INTO audit_logs (invoice_record_id, action, previous_state, new_state, details)
       VALUES ($1, 'STATUS_CHANGE', $2, $3, $4)`,
      [invoice.id, invoice.status, targetStatus, JSON.stringify({ reason: reason ?? null })]
    );
    await client.query("COMMIT");
    response.json({ success: true, data: rowToInvoice(updated.rows[0]), message: "Estado actualizado." });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

invoicesRouter.post("/:id/finance-register", requireRoles("FINANZAS", "ADMIN"), async (request, response) => {
  const parsed = financeRegistrationSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ success: false, message: "Revisa los datos de facturación.", errorCode: "VALIDATION_ERROR", details: parsed.error.issues });
    return;
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `UPDATE invoice_records SET invoice_number = $2, invoice_date = $3,
        tracking_number = $4, filed_date = $5, status = 'INVOICED', updated_at = NOW()
       WHERE id = $1 AND status = 'IN_BILLING' RETURNING *`,
      [request.params.id, parsed.data.invoiceNumber, parsed.data.invoiceDate,
        parsed.data.trackingNumber, parsed.data.filedDate]
    );
    if (!rows[0]) {
      await client.query("ROLLBACK");
      response.status(409).json({ success: false, message: "El expediente no está en facturación o no existe.", errorCode: "INVALID_FINANCE_REGISTRATION" });
      return;
    }
    await client.query(
      `INSERT INTO audit_logs (invoice_record_id, action, previous_state, new_state, details)
       VALUES ($1, 'FINANCE_REGISTERED', 'IN_BILLING', 'INVOICED', $2)`,
      [request.params.id, JSON.stringify(parsed.data)]
    );
    await client.query("COMMIT");
    response.json({ success: true, data: rowToInvoice(rows[0]), message: "Factura registrada." });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});
