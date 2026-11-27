import { z } from "zod";

export const invoiceStatuses = [
  "DRAFT", "SENT_TO_CLIENT", "PENDING_SUPPORTS", "IN_REVIEW",
  "SENT_TO_FINANCE", "IN_BILLING", "FINANCE_REJECTED",
  "INVOICED", "FILED", "CLOSED", "CANCELLED"
] as const;

export type InvoiceStatus = (typeof invoiceStatuses)[number];

export const createInvoiceSchema = z.object({
  projectName: z.string().trim().min(1).max(180),
  clientName: z.string().trim().min(1).max(180),
  purchaseOrderNumber: z.string().trim().max(100).optional().default(""),
  deliveryNoteNumber: z.string().trim().max(100).optional().default(""),
  amount: z.coerce.number().positive().max(999999999999),
  currency: z.string().trim().length(3).transform((value) => value.toUpperCase()).default("USD"),
  supplier: z.string().trim().min(1).max(180),
  workDescription: z.string().trim().min(1).max(5000),
  zone: z.string().trim().max(120).optional().default(""),
  serviceMonth: z.union([z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), z.literal("")]).optional().default(""),
  concept: z.string().trim().max(120).optional().default("")
});

export const transitionSchema = z.object({
  targetStatus: z.enum(invoiceStatuses),
  reason: z.string().trim().max(1000).optional()
});

export const financeRegistrationSchema = z.object({
  invoiceNumber: z.string().trim().min(1).max(100),
  invoiceDate: z.string().date(),
  trackingNumber: z.string().trim().min(1).max(100),
  filedDate: z.string().date()
});

export const allowedTransitions: Record<InvoiceStatus, readonly InvoiceStatus[]> = {
  DRAFT: ["SENT_TO_CLIENT", "CANCELLED"],
  SENT_TO_CLIENT: ["PENDING_SUPPORTS"],
  PENDING_SUPPORTS: ["IN_REVIEW", "CANCELLED"],
  IN_REVIEW: ["PENDING_SUPPORTS", "SENT_TO_FINANCE"],
  SENT_TO_FINANCE: ["IN_BILLING", "FINANCE_REJECTED"],
  FINANCE_REJECTED: ["IN_REVIEW"],
  IN_BILLING: ["INVOICED"],
  INVOICED: ["FILED"],
  FILED: ["CLOSED"],
  CLOSED: [],
  CANCELLED: []
};

export function isInvoiceStatus(status: string): status is InvoiceStatus {
  return invoiceStatuses.includes(status as InvoiceStatus);
}

export function canTransition(currentStatus: string, targetStatus: InvoiceStatus) {
  return isInvoiceStatus(currentStatus) && allowedTransitions[currentStatus].includes(targetStatus);
}

export function isCompleteForFinance(invoice: {
  amount: unknown;
  purchase_order_number: unknown;
  delivery_note_number: unknown;
  supplier: unknown;
  work_description: unknown;
}) {
  return Number(invoice.amount) > 0
    && Boolean(invoice.purchase_order_number)
    && Boolean(invoice.delivery_note_number)
    && Boolean(invoice.supplier)
    && Boolean(invoice.work_description);
}

export const rowToInvoice = (row: Record<string, unknown>) => ({
  id: row.id,
  code: row.code,
  projectName: row.project_name,
  clientName: row.client_name,
  purchaseOrderNumber: row.purchase_order_number,
  deliveryNoteNumber: row.delivery_note_number,
  amount: Number(row.amount),
  currency: row.currency,
  supplier: row.supplier,
  workDescription: row.work_description,
  receptionDate: row.reception_date,
  zone: row.zone,
  serviceMonth: row.service_month,
  concept: row.concept,
  status: row.status,
  invoiceNumber: row.invoice_number,
  invoiceDate: row.invoice_date,
  trackingNumber: row.tracking_number,
  filedDate: row.filed_date,
  createdBy: row.created_by,
  createdAt: row.created_at,
  updatedAt: row.updated_at
});
