import assert from "node:assert/strict";
import test from "node:test";
import { canChangeInvoiceStatus, canCreateInvoice, canRegisterFinance } from "./access.js";
import { canTransition, createInvoiceSchema, isCompleteForFinance, isInvoiceStatus } from "./invoice.js";

test("create invoice schema normalizes values and supplies optional defaults", () => {
  const parsed = createInvoiceSchema.parse({
    projectName: "  Project  ",
    clientName: "Client",
    amount: "150.50",
    currency: "eur",
    supplier: "Supplier",
    workDescription: "Inspection"
  });

  assert.equal(parsed.projectName, "Project");
  assert.equal(parsed.amount, 150.5);
  assert.equal(parsed.currency, "EUR");
  assert.equal(parsed.purchaseOrderNumber, "");
  assert.equal(parsed.serviceMonth, "");
});

test("create invoice schema rejects non-positive amounts and invalid service months", () => {
  const result = createInvoiceSchema.safeParse({
    projectName: "Project",
    clientName: "Client",
    amount: 0,
    supplier: "Supplier",
    workDescription: "Inspection",
    serviceMonth: "2026-13"
  });

  assert.equal(result.success, false);
});

test("invoice transitions accept only the configured next statuses", () => {
  assert.equal(isInvoiceStatus("IN_REVIEW"), true);
  assert.equal(isInvoiceStatus("UNKNOWN"), false);
  assert.equal(canTransition("IN_REVIEW", "SENT_TO_FINANCE"), true);
  assert.equal(canTransition("DRAFT", "INVOICED"), false);
  assert.equal(canTransition("CLOSED", "DRAFT"), false);
});

test("finance submission requires positive amount and all required support fields", () => {
  const invoice = {
    amount: "120.00",
    purchase_order_number: "PO-123",
    delivery_note_number: "DN-123",
    supplier: "Supplier",
    work_description: "Inspection"
  };

  assert.equal(isCompleteForFinance(invoice), true);
  assert.equal(isCompleteForFinance({ ...invoice, delivery_note_number: null }), false);
  assert.equal(isCompleteForFinance({ ...invoice, amount: "0" }), false);
});

test("role permissions separate project, finance, read-only, and admin actions", () => {
  assert.equal(canCreateInvoice(["JP"]), true);
  assert.equal(canCreateInvoice(["PMO"]), false);
  assert.equal(canChangeInvoiceStatus(["JP"], "SENT_TO_FINANCE"), true);
  assert.equal(canChangeInvoiceStatus(["JP"], "IN_BILLING"), false);
  assert.equal(canChangeInvoiceStatus(["FINANZAS"], "FINANCE_REJECTED"), true);
  assert.equal(canRegisterFinance(["FINANZAS"]), true);
  assert.equal(canRegisterFinance(["PMO"]), false);
  assert.equal(canChangeInvoiceStatus(["ADMIN"], "IN_BILLING"), true);
});
