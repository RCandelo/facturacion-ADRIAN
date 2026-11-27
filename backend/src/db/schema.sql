CREATE SEQUENCE IF NOT EXISTS invoice_code_seq START WITH 1;

CREATE TABLE IF NOT EXISTS invoice_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(32) NOT NULL UNIQUE,
  project_name VARCHAR(180) NOT NULL,
  client_name VARCHAR(180) NOT NULL,
  purchase_order_number VARCHAR(100),
  delivery_note_number VARCHAR(100),
  amount NUMERIC(14, 2) NOT NULL CHECK (amount >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  supplier VARCHAR(180) NOT NULL,
  work_description TEXT NOT NULL,
  reception_date DATE,
  zone VARCHAR(120),
  service_month CHAR(7),
  concept VARCHAR(120),
  status VARCHAR(32) NOT NULL DEFAULT 'DRAFT' CHECK (status IN (
    'DRAFT', 'SENT_TO_CLIENT', 'PENDING_SUPPORTS', 'IN_REVIEW',
    'SENT_TO_FINANCE', 'IN_BILLING', 'FINANCE_REJECTED',
    'INVOICED', 'FILED', 'CLOSED', 'CANCELLED'
  )),
  invoice_number VARCHAR(100),
  invoice_date DATE,
  tracking_number VARCHAR(100),
  filed_date DATE,
  created_by VARCHAR(180) NOT NULL DEFAULT 'Usuario actual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS invoice_records_status_created_idx
  ON invoice_records (status, created_at DESC);
CREATE INDEX IF NOT EXISTS invoice_records_code_idx
  ON invoice_records (code);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_record_id UUID NOT NULL REFERENCES invoice_records(id),
  action VARCHAR(40) NOT NULL,
  previous_state VARCHAR(32),
  new_state VARCHAR(32),
  details JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS audit_logs_invoice_created_idx
  ON audit_logs (invoice_record_id, created_at);

CREATE TABLE IF NOT EXISTS app_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(320) NOT NULL UNIQUE,
  password_hash TEXT,
  role VARCHAR(20) NOT NULL CHECK (role IN ('JP', 'FINANZAS', 'PMO', 'ADMIN')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  session_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE app_users ALTER COLUMN password_hash DROP NOT NULL;

CREATE INDEX IF NOT EXISTS app_users_role_active_idx
  ON app_users (role, is_active);

CREATE TABLE IF NOT EXISTS user_identities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  app_user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  provider VARCHAR(40) NOT NULL,
  issuer VARCHAR(255) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider, issuer, subject),
  UNIQUE (app_user_id, provider, issuer)
);

CREATE INDEX IF NOT EXISTS user_identities_app_user_idx
  ON user_identities (app_user_id);

CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_record_id UUID NOT NULL REFERENCES invoice_records(id) ON DELETE CASCADE,
  document_type VARCHAR(40) NOT NULL CHECK (document_type IN ('ALBARAN', 'PEDIDO', 'FACTURA_PDF', 'CORREO', 'ACTA', 'OTRO')),
  original_filename VARCHAR(255) NOT NULL,
  file_storage_path TEXT NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  extracted_metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  ocr_confidence_score NUMERIC(5,2),
  processing_status VARCHAR(32) NOT NULL DEFAULT 'COMPLETADO',
  uploaded_by VARCHAR(180) NOT NULL DEFAULT 'Usuario actual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS documents_invoice_idx ON documents (invoice_record_id, created_at DESC);
