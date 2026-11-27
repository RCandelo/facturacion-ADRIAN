import type { AppRole, AuthenticatedUser } from "./auth/roles";

const API_URL = import.meta.env.VITE_API_URL || "/api/v1";

export type InvoiceStatus =
  | "DRAFT" | "SENT_TO_CLIENT" | "PENDING_SUPPORTS" | "IN_REVIEW"
  | "SENT_TO_FINANCE" | "IN_BILLING" | "FINANCE_REJECTED"
  | "INVOICED" | "FILED" | "CLOSED" | "CANCELLED";

export interface Invoice {
  id: string;
  code: string;
  projectName: string;
  clientName: string;
  purchaseOrderNumber: string | null;
  deliveryNoteNumber: string | null;
  amount: number;
  currency: string;
  supplier: string;
  workDescription: string;
  zone: string | null;
  serviceMonth: string | null;
  concept: string | null;
  status: InvoiceStatus;
  invoiceNumber: string | null;
  trackingNumber: string | null;
  createdAt: string;
  history?: AuditEvent[];
}

export interface AuditEvent {
  id: string;
  action: string;
  previousState: InvoiceStatus | null;
  newState: InvoiceStatus | null;
  details: { reason?: string; [key: string]: unknown };
  createdAt: string;
}

export type DocumentType = "ALBARAN" | "PEDIDO" | "FACTURA_PDF" | "CORREO" | "ACTA" | "OTRO";

export interface ExtractedMetadata {
  purchaseOrderNumber?: string;
  deliveryNoteNumber?: string;
  amount?: number;
  currency?: string;
  receptionDate?: string;
  confidenceScore?: number;
  textSnippet?: string;
}

export interface InvoiceDocument {
  id: string;
  invoiceId: string;
  documentType: DocumentType;
  filename: string;
  mimeType: string;
  size: number;
  processingStatus: string;
  extractedMetadata?: ExtractedMetadata;
  ocrConfidenceScore?: number;
  uploadedBy: string;
  createdAt: string;
}

export interface Metrics {
  active: number;
  finance_queue: number;
  billed_this_month: number;
  needs_attention: number;
  filed: number;
  in_review: number;
}

export type SLASeverity = "CRITICAL" | "HIGH" | "MEDIUM";

export interface SLAAlertItem {
  id: string;
  invoiceId: string;
  code: string;
  projectName: string;
  clientName: string;
  status: InvoiceStatus;
  amount: number;
  currency: string;
  hoursElapsed: number;
  slaTargetHours: number;
  severity: SLASeverity;
  message: string;
  updatedAt: string;
}

export interface ManagedUser {
  id: string;
  email: string;
  role: AppRole;
  isActive: boolean;
  createdAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  errorCode?: string;
}

export class ApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly errorCode?: string) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      credentials: "include"
    });
  } catch {
    throw new Error("No se pudo conectar con la API. Comprueba que el backend esté iniciado.");
  }
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error(`El endpoint de API no está disponible o devolvió una respuesta no válida (HTTP ${response.status}).`);
  }
  const result = await response.json() as ApiResponse<T>;
  if (!response.ok || !result.success) {
    throw new ApiError(result.message || "No fue posible completar la solicitud.", response.status, result.errorCode);
  }
  return result.data;
}

export const api = {
  getCurrentUser: () => request<AuthenticatedUser>("/auth/me"),
  login: (email: string, password: string) =>
    request<AuthenticatedUser>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  logout: () => request<null>("/auth/logout", { method: "POST" }),
  getUsers: () => request<ManagedUser[]>("/users"),
  createUser: (user: { email: string; password: string; role: AppRole }) =>
    request<ManagedUser>("/users", { method: "POST", body: JSON.stringify(user) }),
  updateUser: (id: string, changes: { password?: string; role?: AppRole; isActive?: boolean }) =>
    request<ManagedUser>(`/users/${id}`, { method: "PATCH", body: JSON.stringify(changes) }),
  getMetrics: () => request<Metrics>("/dashboard/metrics"),
  getInvoices: (search = "") => request<Invoice[]>(`/invoices?search=${encodeURIComponent(search)}`),
  getInvoice: (id: string) => request<Invoice>(`/invoices/${id}`),
  createInvoice: (invoice: Record<string, string | number>) =>
    request<Invoice>("/invoices", { method: "POST", body: JSON.stringify(invoice) }),
  transition: (id: string, targetStatus: InvoiceStatus, reason?: string) =>
    request<Invoice>(`/invoices/${id}/transition`, {
      method: "POST",
      body: JSON.stringify({ targetStatus, reason })
    }),
  registerFinance: (id: string, data: {
    invoiceNumber: string;
    invoiceDate: string;
    trackingNumber: string;
    filedDate: string;
  }) => request<Invoice>(`/invoices/${id}/finance-register`, {
    method: "POST",
    body: JSON.stringify(data)
  }),
  getInvoiceDocuments: (invoiceId: string) =>
    request<InvoiceDocument[]>(`/invoices/${invoiceId}/documents`),
  uploadInvoiceDocument: async (invoiceId: string, file: File, documentType: DocumentType): Promise<InvoiceDocument> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("documentType", documentType);

    const response = await fetch(`${API_URL}/invoices/${invoiceId}/documents`, {
      method: "POST",
      body: formData,
      credentials: "include"
    });

    if (!response.headers.get("content-type")?.includes("application/json")) {
      throw new Error(`Error en el servidor al subir el archivo (HTTP ${response.status}).`);
    }

    const result = (await response.json()) as ApiResponse<InvoiceDocument>;
    if (!response.ok || !result.success) {
      throw new ApiError(result.message || "Error al subir documento.", response.status, result.errorCode);
    }
    return result.data;
  },
  deleteDocument: (documentId: string) =>
    request<{ message: string }>(`/documents/${documentId}`, { method: "DELETE" }),
  getDocumentDownloadUrl: (documentId: string) =>
    `${API_URL}/documents/${documentId}/download`,
  applyDocumentExtraction: (
    invoiceId: string,
    data: {
      purchaseOrderNumber?: string;
      deliveryNoteNumber?: string;
      amount?: number;
      currency?: string;
      receptionDate?: string;
    }
  ) =>
    request<Invoice>(`/invoices/${invoiceId}/apply-extraction`, {
      method: "POST",
      body: JSON.stringify(data)
    }),
  getSLAAlerts: () => request<SLAAlertItem[]>("/dashboard/alerts"),
  getExportCsvUrl: (params?: { status?: string; client?: string; dateFrom?: string; dateTo?: string }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.client) query.set("client", params.client);
    if (params?.dateFrom) query.set("dateFrom", params.dateFrom);
    if (params?.dateTo) query.set("dateTo", params.dateTo);
    return `${API_URL}/reports/export-csv?${query.toString()}`;
  }
};
