import fs from "node:fs/promises";
import pdf from "pdf-parse";

export interface ExtractedDocumentData {
  purchaseOrderNumber?: string;
  deliveryNoteNumber?: string;
  amount?: number;
  currency?: string;
  receptionDate?: string;
  confidenceScore: number;
  textSnippet?: string;
}

function parseAmount(raw: string): number | undefined {
  const cleaned = raw.trim();
  // Handle European format: 1.250,50 -> 1250.50
  if (/^\d{1,3}(?:\.\d{3})*,\d{2}$/.test(cleaned)) {
    return parseFloat(cleaned.replace(/\./g, "").replace(",", "."));
  }
  // Handle US format: 1,250.50 -> 1250.50
  if (/^\d{1,3}(?:,\d{3})*\.\d{2}$/.test(cleaned)) {
    return parseFloat(cleaned.replace(/,/g, ""));
  }
  // Standard simple decimal: 1250.50 or 1250,50
  const normalized = cleaned.replace(",", ".");
  const num = parseFloat(normalized);
  return isNaN(num) || num <= 0 ? undefined : num;
}

export async function parsePdfDocument(filePath: string): Promise<ExtractedDocumentData> {
  try {
    const dataBuffer = await fs.readFile(filePath);
    const pdfData = await pdf(dataBuffer);
    const text = pdfData.text || "";

    const result: ExtractedDocumentData = {
      confidenceScore: 0.1
    };

    if (!text.trim()) {
      return result;
    }

    // 1. Detect Purchase Order / Pedido
    const poPatterns = [
      /(?:PEDIDO|ORDEN DE COMPRA|ORDEN DE SERVICIO|PURCHASE ORDER|P\.O\.|PO)[:#\s]+([A-Z0-9-]{4,25})/i,
      /\b(45\d{8})\b/, // SAP Standard PO
      /\b(OC-\d{4,10})\b/i,
      /\b(PO-\d{4,10})\b/i
    ];

    for (const pattern of poPatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        result.purchaseOrderNumber = match[1].trim();
        result.confidenceScore += 0.35;
        break;
      }
    }

    // 2. Detect Delivery Note / Albarán / HES
    const dnPatterns = [
      /(?:ALBAR[AÁ]N|HES|HOJA DE ENTRADA|REMISI[OÓ]N|DELIVERY NOTE|Nº ENTREGA)[:#\s]+([A-Z0-9-]{4,25})/i,
      /\b(ALB-\d{4,10})\b/i,
      /\b(HES-\d{4,10})\b/i
    ];

    for (const pattern of dnPatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        result.deliveryNoteNumber = match[1].trim();
        result.confidenceScore += 0.35;
        break;
      }
    }

    // 3. Detect Amount / Importe
    const amountPatterns = [
      /(?:TOTAL(?: A PAGAR| FACTURA| LÍQUIDO)?|BASE IMPONIBLE|IMPORTE TOTAL)[:\s]+(?:EUR|€|\$)?\s*([\d.,]{3,14})/i,
      /([\d.,]{3,14})\s*(?:EUR|€|\$)\b/
    ];

    for (const pattern of amountPatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        const val = parseAmount(match[1]);
        if (val) {
          result.amount = val;
          result.confidenceScore += 0.2;
          break;
        }
      }
    }

    // 4. Detect Currency
    if (/EUR|€/i.test(text)) {
      result.currency = "EUR";
    } else if (/USD|\$/i.test(text)) {
      result.currency = "USD";
    } else if (/COP/i.test(text)) {
      result.currency = "COP";
    }

    // 5. Detect Date
    const dateMatch = text.match(/\b(\d{2})[/-](\d{2})[/-](\d{4})\b/);
    if (dateMatch) {
      const [, day, month, year] = dateMatch;
      result.receptionDate = `${year}-${month}-${day}`;
      result.confidenceScore += 0.1;
    }

    // Snippet for preview
    result.textSnippet = text.slice(0, 300).replace(/\s+/g, " ").trim();
    result.confidenceScore = Math.min(Number(result.confidenceScore.toFixed(2)), 1.0);

    return result;
  } catch (error) {
    console.error("Error al procesar PDF con pdf-parse:", error);
    return {
      confidenceScore: 0.0
    };
  }
}
