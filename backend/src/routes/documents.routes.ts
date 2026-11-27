import { Router } from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { requireAuth, requireRoles } from "../auth/auth.middleware.js";
import { appRoles } from "../domain/access.js";
import { pool } from "../db/pool.js";
import { parsePdfDocument } from "../services/pdf-parser.service.js";
import { rowToInvoice } from "../domain/invoice.js";

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const uploadDir = isServerless
  ? path.resolve(os.tmpdir(), "sgtf-uploads", "documents")
  : path.resolve(process.cwd(), "uploads", "documents");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    const safeName = `${randomUUID()}${ext}`;
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024 // 25 MB
  }
});

export const documentsRouter = Router();

documentsRouter.use(requireAuth);

const validDocTypes = ["ALBARAN", "PEDIDO", "FACTURA_PDF", "CORREO", "ACTA", "OTRO"] as const;
type DocumentType = (typeof validDocTypes)[number];

// List documents for an invoice
documentsRouter.get("/invoices/:invoiceId/documents", requireRoles(...appRoles), async (req, res) => {
  const { invoiceId } = req.params;
  const { rows } = await pool.query(
    `SELECT id, invoice_record_id AS "invoiceId", document_type AS "documentType",
            original_filename AS "filename", mime_type AS "mimeType",
            file_size_bytes AS "size", processing_status AS "processingStatus",
            extracted_metadata AS "extractedMetadata", ocr_confidence_score AS "ocrConfidenceScore",
            uploaded_by AS "uploadedBy", created_at AS "createdAt"
     FROM documents
     WHERE invoice_record_id = $1
     ORDER BY created_at DESC`,
    [invoiceId]
  );
  res.json({ success: true, data: rows });
});

// Upload and optionally auto-extract a document for an invoice
documentsRouter.post(
  "/invoices/:invoiceId/documents",
  requireRoles("JP", "FINANZAS", "ADMIN"),
  upload.single("file"),
  async (req, res) => {
    const { invoiceId } = req.params;
    const file = req.file;

    if (!file) {
      res.status(400).json({ success: false, message: "No se proporcionó ningún archivo.", errorCode: "FILE_REQUIRED" });
      return;
    }

    const docTypeRaw = String(req.body.documentType || "OTRO").toUpperCase();
    const documentType: DocumentType = validDocTypes.includes(docTypeRaw as DocumentType)
      ? (docTypeRaw as DocumentType)
      : "OTRO";

    const userEmail = req.authUser?.email || "Usuario actual";

    // Auto-parse PDF if applicable
    let extractedMetadata: Record<string, unknown> = {};
    let confidenceScore: number | null = null;
    if (file.mimetype === "application/pdf" || file.originalname.toLowerCase().endsWith(".pdf")) {
      const parsed = await parsePdfDocument(file.path);
      extractedMetadata = parsed as unknown as Record<string, unknown>;
      confidenceScore = parsed.confidenceScore;
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // Verify invoice exists
      const { rows: invRows } = await client.query("SELECT id, code FROM invoice_records WHERE id = $1", [invoiceId]);
      if (!invRows[0]) {
        await client.query("ROLLBACK");
        await unlink(file.path).catch(() => {});
        res.status(404).json({ success: false, message: "El expediente no existe.", errorCode: "INVOICE_NOT_FOUND" });
        return;
      }

      const { rows: docRows } = await client.query(
        `INSERT INTO documents
          (invoice_record_id, document_type, original_filename, file_storage_path, mime_type, file_size_bytes,
           extracted_metadata, ocr_confidence_score, uploaded_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, invoice_record_id AS "invoiceId", document_type AS "documentType",
                   original_filename AS "filename", mime_type AS "mimeType",
                   file_size_bytes AS "size", processing_status AS "processingStatus",
                   extracted_metadata AS "extractedMetadata", ocr_confidence_score AS "ocrConfidenceScore",
                   uploaded_by AS "uploadedBy", created_at AS "createdAt"`,
        [
          invoiceId,
          documentType,
          file.originalname,
          file.path,
          file.mimetype,
          file.size,
          JSON.stringify(extractedMetadata),
          confidenceScore,
          userEmail
        ]
      );

      // Audit log entry
      await client.query(
        `INSERT INTO audit_logs (invoice_record_id, action, details)
         VALUES ($1, 'ATTACHMENT_ADDED', $2)`,
        [
          invoiceId,
          JSON.stringify({
            documentId: docRows[0].id,
            filename: file.originalname,
            documentType,
            size: file.size,
            autoExtracted: Boolean(confidenceScore && confidenceScore > 0.2),
            uploader: userEmail
          })
        ]
      );

      await client.query("COMMIT");
      res.status(201).json({
        success: true,
        data: docRows[0],
        message: "Documento adjuntado y analizado con éxito."
      });
    } catch (error) {
      await client.query("ROLLBACK");
      await unlink(file.path).catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }
);

// Apply extracted document metadata into invoice fields
documentsRouter.post(
  "/invoices/:invoiceId/apply-extraction",
  requireRoles("JP", "ADMIN"),
  async (req, res) => {
    const { invoiceId } = req.params;
    const { purchaseOrderNumber, deliveryNoteNumber, amount, currency, receptionDate } = req.body;

    const userEmail = req.authUser?.email || "Usuario actual";
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const { rows: invRows } = await client.query("SELECT * FROM invoice_records WHERE id = $1", [invoiceId]);
      if (!invRows[0]) {
        await client.query("ROLLBACK");
        res.status(404).json({ success: false, message: "Expediente no encontrado.", errorCode: "INVOICE_NOT_FOUND" });
        return;
      }

      const updates: string[] = [];
      const values: unknown[] = [];
      let idx = 1;

      if (purchaseOrderNumber) {
        updates.push(`purchase_order_number = $${idx++}`);
        values.push(purchaseOrderNumber);
      }
      if (deliveryNoteNumber) {
        updates.push(`delivery_note_number = $${idx++}`);
        values.push(deliveryNoteNumber);
      }
      if (amount && Number(amount) > 0) {
        updates.push(`amount = $${idx++}`);
        values.push(Number(amount));
      }
      if (currency) {
        updates.push(`currency = $${idx++}`);
        values.push(currency);
      }
      if (receptionDate) {
        updates.push(`reception_date = $${idx++}`);
        values.push(receptionDate);
      }

      if (updates.length === 0) {
        await client.query("ROLLBACK");
        res.status(400).json({ success: false, message: "No se especificaron campos válidos para actualizar.", errorCode: "NO_FIELDS" });
        return;
      }

      updates.push(`updated_at = NOW()`);
      values.push(invoiceId);

      const sql = `UPDATE invoice_records SET ${updates.join(", ")} WHERE id = $${idx} RETURNING *`;
      const { rows: updatedRows } = await client.query(sql, values);

      await client.query(
        `INSERT INTO audit_logs (invoice_record_id, action, details)
         VALUES ($1, 'EXTRACTION_APPLIED', $2)`,
        [
          invoiceId,
          JSON.stringify({
            appliedBy: userEmail,
            fields: { purchaseOrderNumber, deliveryNoteNumber, amount, currency, receptionDate }
          })
        ]
      );

      await client.query("COMMIT");
      res.json({
        success: true,
        data: rowToInvoice(updatedRows[0]),
        message: "Datos del documento aplicados al expediente correctamente."
      });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
);

// Download or preview a document
documentsRouter.get("/documents/:id/download", requireRoles(...appRoles), async (req, res) => {
  const { id } = req.params;
  const { rows } = await pool.query(
    "SELECT id, original_filename, file_storage_path, mime_type FROM documents WHERE id = $1",
    [id]
  );

  if (!rows[0]) {
    res.status(404).json({ success: false, message: "Documento no encontrado.", errorCode: "DOCUMENT_NOT_FOUND" });
    return;
  }

  const doc = rows[0];
  if (!fs.existsSync(doc.file_storage_path)) {
    res.status(404).json({ success: false, message: "El archivo físico no se encuentra en el servidor.", errorCode: "FILE_NOT_FOUND" });
    return;
  }

  res.setHeader("Content-Type", doc.mime_type || "application/octet-stream");
  res.setHeader(
    "Content-Disposition",
    `inline; filename="${encodeURIComponent(doc.original_filename)}"`
  );

  res.sendFile(path.resolve(doc.file_storage_path));
});

// Delete a document
documentsRouter.delete("/documents/:id", requireRoles("JP", "FINANZAS", "ADMIN"), async (req, res) => {
  const { id } = req.params;
  const { rows } = await pool.query(
    "SELECT id, invoice_record_id, original_filename, file_storage_path FROM documents WHERE id = $1",
    [id]
  );

  if (!rows[0]) {
    res.status(404).json({ success: false, message: "Documento no encontrado.", errorCode: "DOCUMENT_NOT_FOUND" });
    return;
  }

  const doc = rows[0];
  const userEmail = req.authUser?.email || "Usuario actual";

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM documents WHERE id = $1", [id]);
    await client.query(
      `INSERT INTO audit_logs (invoice_record_id, action, details)
       VALUES ($1, 'ATTACHMENT_DELETED', $2)`,
      [
        doc.invoice_record_id,
        JSON.stringify({
          documentId: id,
          filename: doc.original_filename,
          deletedBy: userEmail
        })
      ]
    );
    await client.query("COMMIT");

    // Remove file from disk
    if (fs.existsSync(doc.file_storage_path)) {
      await unlink(doc.file_storage_path).catch(() => {});
    }

    res.json({ success: true, message: "Documento eliminado correctamente." });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});
