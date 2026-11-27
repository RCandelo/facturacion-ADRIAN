import { pool } from "./pool.js";

const samples = [
  ["Mantenimiento Planta Norte", "Acme Industrial", "450091823", "ALB-88421", 24500, "EUR", "invoice Servicios Técnicos", "Inspección y mantenimiento preventivo de equipos.", "Madrid", "2026-10", "Inspección", "IN_REVIEW"],
  ["Inspección Línea 4", "Iberia Energía", "OC-2026-0084", "HES-11902", 18750, "EUR", "invoice Norcontrol", "Inspección reglamentaria de línea de producción.", "Bilbao", "2026-10", "Inspección", "SENT_TO_FINANCE"],
  ["Auditoría de seguridad", "Grupo Horizonte", "PO-771204", "ALB-22031", 39200, "EUR", "invoice+ Seguridad", "Auditoría de seguridad y plan de acciones correctivas.", "Barcelona", "2026-09", "Auditoría", "IN_BILLING"],
  ["Control ambiental Q3", "Aguas del Sur", "450092015", "HES-12018", 12800, "EUR", "invoice Environmental", "Seguimiento de indicadores ambientales del tercer trimestre.", "Sevilla", "2026-09", "Medio ambiente", "FINANCE_REJECTED"],
  ["Certificación de equipos", "Logística Central", "OC-551908", "ALB-90155", 31500, "EUR", "invoice Certificación", "Certificación anual de equipos de elevación.", "Valencia", "2026-08", "Certificación", "FILED"],
  ["Calibración instrumental", "TecnoFab España", null, null, 8600, "EUR", "invoice Metrology", "Calibración de instrumentación de laboratorio.", "Zaragoza", "2026-10", "Metrología", "DRAFT"]
] as const;

try {
  const existing = await pool.query("SELECT COUNT(*)::int AS count FROM invoice_records");
  if (existing.rows[0].count > 0) {
    console.log("Seed skipped: invoice records already exist.");
  } else {
    for (const [index, sample] of samples.entries()) {
      const codeResult = await pool.query(
        "SELECT 'EXP-' || EXTRACT(YEAR FROM CURRENT_DATE)::text || '-' || LPAD(nextval('invoice_code_seq')::text, 5, '0') AS code"
      );
      const result = await pool.query(
        `INSERT INTO invoice_records
          (code, project_name, client_name, purchase_order_number, delivery_note_number,
           amount, currency, supplier, work_description, zone, service_month, concept, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING id, status`,
        [codeResult.rows[0].code, ...sample]
      );
      await pool.query(
        `INSERT INTO audit_logs (invoice_record_id, action, new_state, details)
         VALUES ($1, 'CREATED', $2, $3)`,
        [result.rows[0].id, result.rows[0].status, JSON.stringify({ source: "demo seed", sample: index + 1 })]
      );
    }
    console.log(`Seeded ${samples.length} example invoice records.`);
  }
} catch (error) {
  console.error("Database seed failed.", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
