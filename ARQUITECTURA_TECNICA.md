# Documento de Arquitectura Técnica y Guía Maestra del Sistema

## Sistema de Gestión y Trazabilidad de Facturación (SGTF)

---

# 1. Arquitectura Técnica Global

## 1.1 Diagrama de Arquitectura del Sistema (C4 Container)

```mermaid
flowchart TB
    subgraph ClientLayer ["Capa de Presentación (Frontend)"]
        SPA["SPA (React + TypeScript + Vite)"]
        DocViewer["Visor Documental Integrado"]
        StateStore["Estado Global (Zustand / TanStack Query)"]
        UIComponents["Design System Reutilizable (Modales, Toasts, DataTables)"]
    end

    subgraph APIGateway ["Capa de Entrada y Seguridad"]
        Nginx["Reverse Proxy / Nginx Gateway"]
        AuthMiddleware["JWT / RBAC Middleware & Rate Limiter"]
    end

    subgraph BackendCore ["Capa de Lógica de Negocio (Backend Modular)"]
        Controllers["Controllers (Validación DTO / HTTP)"]
        Services["Domain Services (Reglas de Negocio, Máquina de Estados)"]
        Repositories["Repositories (Capa de Acceso a Datos / ORM)"]
        EventBus["Event Emitter / Background Dispatcher"]
    end

    subgraph WorkersLayer ["Capa de Procesamiento Asíncrono (Workers)"]
        Queue["Message Queue (BullMQ / Redis)"]
        OCRWorker["Worker OCR / Extracción IA Documental (Tesseract / LLM Vision)"]
        NotificationWorker["Worker de Notificaciones (Email, WebSockets, Teams)"]
        SLAWorker["Worker Cron Monitor de SLAs y Vencimientos"]
    end

    subgraph PersistenceLayer ["Capa de Persistencia y Almacenamiento"]
        Database[("PostgreSQL 16 - Base de Datos Relacional")]
        RedisCache[("Redis 7 - Caché, Sesiones & Colas")]
        ObjectStorage[("MinIO / AWS S3 / Azure Blob - Almacenamiento Documental")]
    end

    SPA --> Nginx
    Nginx --> AuthMiddleware
    AuthMiddleware --> Controllers
    Controllers --> Services
    Services --> Repositories
    Repositories --> Database
    Services --> EventBus
    EventBus --> Queue
    Queue --> OCRWorker
    Queue --> NotificationWorker
    Queue --> SLAWorker
    OCRWorker --> ObjectStorage
    OCRWorker --> Database
    NotificationWorker --> RedisCache
```

---

## 1.2 Flujo de Datos y Eventos (Secuencia de Procesamiento OCR y Facturación)

```mermaid
sequenceDiagram
    autonumber
    actor JP as Jefe de Proyecto
    participant UI as Frontend (SPA)
    participant API as Backend (API REST)
    participant S3 as Storage (S3/MinIO)
    participant Queue as Redis / BullMQ
    participant OCR as OCR/IA Worker
    participant DB as PostgreSQL
    actor FIN as Finanzas

    JP->>UI: Sube PDF de Albarán / Correo
    UI->>API: POST /api/v1/invoices/:id/documents (Multipart)
    API->>S3: Almacena archivo binario
    API->>DB: Inserta registro documento (Estado: PROCESANDO)
    API->>Queue: Encola Job (PROCESS_DOCUMENT_OCR)
    API-->>UI: 202 Accepted { documentId, status: "PROCESANDO" }
    
    Queue->>OCR: Procesa PDF / Imagen
    OCR->>OCR: Ejecuta extracción de texto + LLM parsing estructurado
    OCR->>DB: Actualiza metadatos extraídos + confianza
    OCR->>API: Emite evento WebSocket (DOCUMENT_PARSED)
    API-->>UI: Notificación en tiempo real con datos extraídos
    
    JP->>UI: Revisa y confirma campos (Side-by-Side Viewer)
    JP->>UI: Clic en "Enviar a Finanzas"
    UI->>API: POST /api/v1/invoices/:id/transition (Action: SEND_TO_FINANCE)
    API->>DB: Valida montos y actualiza estado a ENVIADO_FINANZAS
    API->>DB: Inserta registro en tabla de Auditoría
    API->>Queue: Encola Job (NOTIFY_FINANCE_TEAM)
    
    FIN->>UI: Visualiza expediente en Bandeja de Finanzas
    FIN->>UI: Aprueba y registra Factura y Radicado
    UI->>API: POST /api/v1/invoices/:id/finance-approval
    API->>DB: Actualiza estado a FACTURADO / RADICADO
    API-->>UI: 200 OK + Toast de éxito
```

---

# 2. Estructura de Código del Proyecto

La estructura respeta estrictamente los principios de modularidad, separación de responsabilidades y la **Guía Maestra de Desarrollo**.

```text
sgtf-platform/
├── backend/
│   ├── src/
│   │   ├── config/             # Variables de entorno, conexiones a DB, Redis, Storage
│   │   │   ├── database.ts
│   │   │   ├── redis.ts
│   │   │   └── storage.ts
│   │   ├── controllers/        # Controladores HTTP (Manejo de Request/Response)
│   │   │   ├── auth.controller.ts
│   │   │   ├── invoice.controller.ts
│   │   │   ├── delivery-note.controller.ts
│   │   │   ├── document.controller.ts
│   │   │   ├── dashboard.controller.ts
│   │   │   └── audit.controller.ts
│   │   ├── services/           # Lógica pura de negocio y máquinas de estado
│   │   │   ├── invoice.service.ts
│   │   │   ├── state-machine.service.ts
│   │   │   ├── document-parser.service.ts
│   │   │   ├── notification.service.ts
│   │   │   └── sla-monitor.service.ts
│   │   ├── repositories/       # Consultas y transacciones a Base de Datos
│   │   │   ├── invoice.repository.ts
│   │   │   ├── delivery-note.repository.ts
│   │   │   ├── document.repository.ts
│   │   │   └── audit.repository.ts
│   │   ├── models/             # Interfaces, DTOs y Esquemas de Entidad
│   │   │   ├── invoice.entity.ts
│   │   │   ├── delivery-note.entity.ts
│   │   │   ├── document.entity.ts
│   │   │   └── audit-log.entity.ts
│   │   ├── routes/             # Enrutadores Express / Fastify
│   │   │   ├── index.ts
│   │   │   ├── invoice.routes.ts
│   │   │   ├── document.routes.ts
│   │   │   └── report.routes.ts
│   │   ├── middlewares/        # Autenticación, RBAC, Error Handler centralizado
│   │   │   ├── auth.middleware.ts
│   │   │   ├── rbac.middleware.ts
│   │   │   ├── rate-limit.middleware.ts
│   │   │   └── error.middleware.ts
│   │   ├── validators/         # Esquemas de validación (Zod / Joi)
│   │   │   ├── invoice.validator.ts
│   │   │   └── document.validator.ts
│   │   ├── utils/              # Funciones auxiliares puras y compartidas
│   │   │   ├── date.util.ts
│   │   │   ├── currency.util.ts
│   │   │   └── response.util.ts
│   │   ├── workers/            # Consumidores de cola (BullMQ / Cron)
│   │   │   ├── ocr.worker.ts
│   │   │   └── notification.worker.ts
│   │   └── tests/              # Pruebas unitarias e integración
│   │       ├── unit/
│   │       └── integration/
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── pages/              # Vistas principales del sistema
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── ProjectManagerInboxPage.tsx
│   │   │   ├── FinanceInboxPage.tsx
│   │   │   ├── InvoiceDetailPage.tsx
│   │   │   ├── ReportsPage.tsx
│   │   │   └── NotFoundPage.tsx
│   │   ├── components/         # Componentes modulares y reutilizables
│   │   │   ├── common/
│   │   │   │   ├── Button/
│   │   │   │   ├── Modal/
│   │   │   │   ├── Toast/
│   │   │   │   ├── DataTable/
│   │   │   │   ├── LoadingSpinner/
│   │   │   │   └── StatusBadge/
│   │   │   ├── invoices/
│   │   │   │   ├── InvoiceForm.tsx
│   │   │   │   ├── InvoiceTimeline.tsx
│   │   │   │   ├── DocumentSideBySideViewer.tsx
│   │   │   │   ├── RejectionReasonModal.tsx
│   │   │   │   └── FinanceApprovalModal.tsx
│   │   │   └── layout/
│   │   │       ├── Navbar.tsx
│   │   │       ├── Sidebar.tsx
│   │   │       └── PageHeader.tsx
│   │   ├── layouts/            # Layouts base (MainLayout, AuthLayout)
│   │   │   └── MainLayout.tsx
│   │   ├── services/           # Clientes HTTP hacia el backend
│   │   │   ├── api.client.ts
│   │   │   ├── invoice.service.ts
│   │   │   ├── document.service.ts
│   │   │   └── dashboard.service.ts
│   │   ├── hooks/              # Custom Hooks reutilizables
│   │   │   ├── useInvoices.ts
│   │   │   ├── useToast.ts
│   │   │   ├── useModal.ts
│   │   │   └── usePermissions.ts
│   │   ├── stores/             # Gestión de estado global (Zustand)
│   │   │   ├── auth.store.ts
│   │   │   └── toast.store.ts
│   │   ├── routes/             # Configuración de rutas y guards de autenticación
│   │   │   └── AppRoutes.tsx
│   │   ├── utils/              # Formateadores, helpers y constantes de UI
│   │   │   ├── formatters.ts
│   │   │   └── constants.ts
│   │   └── styles/             # Variables CSS globales y temas (Design Tokens)
│   │       └── index.css
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

# 3. Modelo de Datos Relacional (PostgreSQL)

```mermaid
erDiagram
    USERS ||--o{ INVOICE_RECORDS : "crea / gestiona"
    CLIENTS ||--o{ PROJECTS : "tiene"
    PROJECTS ||--o{ INVOICE_RECORDS : "pertenece"
    INVOICE_RECORDS ||--o{ DELIVERY_NOTES : "contiene"
    INVOICE_RECORDS ||--o{ DOCUMENTS : "adjunta"
    INVOICE_RECORDS ||--o{ AUDIT_LOGS : "registra historial"
    INVOICE_RECORDS ||--o{ INVOICE_ITEMS : "desglosa"

    USERS {
        uuid id PK
        string email
        string full_name
        string role "JP | FINANZAS | PMO | ADMIN"
        boolean is_active
        timestamp created_at
    }

    CLIENTS {
        uuid id PK
        string tax_id "NIF / NIT / CIF"
        string business_name
        string payment_terms "30_DIAS | 60_DIAS"
        boolean is_active
    }

    PROJECTS {
        uuid id PK
        uuid client_id FK
        string project_code
        string name
        string cost_center
        uuid manager_id FK
    }

    INVOICE_RECORDS {
        uuid id PK
        string code "PRE-2026-00001"
        uuid project_id FK
        uuid client_id FK
        decimal total_amount
        decimal tax_amount
        string currency "EUR | USD | COP"
        string status "BORRADOR | PENDIENTE_SOPORTES | ENVIADO_FINANZAS | FACTURADO | RADICADO | RECHAZADO"
        string purchase_order_number
        string invoice_number
        string tracking_number "Radicado"
        timestamp invoice_date
        timestamp filed_date "Fecha Radicacion"
        timestamp payment_due_date
        uuid created_by FK
        uuid finance_responsible_id FK
        timestamp created_at
        timestamp updated_at
    }

    DELIVERY_NOTES {
        uuid id PK
        uuid invoice_record_id FK
        string delivery_note_number "Albarán / HES"
        decimal amount
        timestamp reception_date
        string supplier_provider
        string zone
        string period_month
        string concept
        string status "PENDIENTE | VALIDADO | RECHAZADO"
    }

    DOCUMENTS {
        uuid id PK
        uuid invoice_record_id FK
        string document_type "ALBARAN | PEDIDO | FACTURA_PDF | CORREO | ACTA"
        string original_filename
        string file_storage_path
        string mime_type
        bigint file_size_bytes
        jsonb extracted_metadata "Datos OCR/IA"
        decimal ocr_confidence_score
        string processing_status "PROCESANDO | COMPLETADO | FALLIDO"
        timestamp created_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid invoice_record_id FK
        uuid user_id FK
        string action "CREATED | STATUS_CHANGE | REJECTED | APPROVED | ATTACHMENT_ADDED"
        string previous_state
        string new_state
        string rejection_reason
        jsonb change_diff "Campos modificados"
        string ip_address
        timestamp created_at
    }
```

---

# 4. Documentación de API RESTful

Todas las respuestas cumplen con el estándar homogéneo establecido:

### Formato de Respuesta Exitosa
```json
{
  "success": true,
  "data": {},
  "message": "Operación ejecutada con éxito"
}
```

### Formato de Error Homogéneo
```json
{
  "success": false,
  "message": "Descripción amigable del error para el usuario",
  "errorCode": "INVOICE_INVALID_STATE_TRANSITION"
}
```

---

## 4.1 Principales Endpoints

### Módulo de Prefacturas y Facturación
- `POST /api/v1/invoices`: Crea un borrador de prefactura.
- `GET /api/v1/invoices`: Lista prefacturas con paginación, filtros de estado, cliente, fechas y búsqueda.
- `GET /api/v1/invoices/:id`: Obtiene el expediente completo 360° (detalles, albaranes, documentos, timeline).
- `PUT /api/v1/invoices/:id`: Actualiza datos de la prefactura (sólo en estados editables).
- `POST /api/v1/invoices/:id/transition`: Ejecuta una transición de estado en la máquina de estados.
  - Body: `{ "action": "SEND_TO_FINANCE" | "REJECT" | "CANCEL", "reason": "Motivo opcional" }`
- `POST /api/v1/invoices/:id/finance-register`: Finanzas emite número de factura y radicado.
  - Body: `{ "invoiceNumber": "F-2026-904", "invoiceDate": "2026-10-08", "trackingNumber": "RAD-55421", "filedDate": "2026-10-09" }`

### Módulo de Documentos y OCR
- `POST /api/v1/invoices/:id/documents`: Carga archivo PDF/imagen y dispara pipeline de extracción OCR.
- `GET /api/v1/documents/:id/download`: URL firmada para visualización o descarga segura.
- `POST /api/v1/documents/:id/ocr-retry`: Reintenta la extracción documental en caso de anomalía.

### Módulo de Dashboard e Indicadores
- `GET /api/v1/dashboard/metrics`: Totales en pipeline, DSO medio, facturado en el mes actual y distribución por estado.
- `GET /api/v1/dashboard/alerts`: Registros con alerta de vencimiento de SLA activa.

---

# 5. Pipeline de Extracción Documental (Multi-Estrategia Desacoplada)

El sistema implementa el **Patrón Adapter / Strategy**, permitiendo procesar documentos de manera rápida, ligera y sin costos de IA cuando el archivo es un PDF digital estándar, reservando OCR sólo para imágenes o escaneos:

```mermaid
flowchart TD
    Upload["Archivo Cargado (.pdf, .eml, .msg, imagen)"] --> Detector{"Tipo de Archivo / Inspección"}
    
    %% Estrategia 1: Lector PDF Nativo
    Detector -->|PDF con Texto Digital| NativePDF["Estrategia 1: Lector PDF Nativo\n(pdf-parse / pdfjs-dist / pdfplumber)"]
    NativePDF --> TextLayer["Extracción instantánea de texto en memoria"]
    TextLayer --> RuleEngine["Motor de Reglas / Regex & Plantillas por Cliente"]
    
    %% Estrategia 2: Lector de Correos
    Detector -->|Correo .eml / .msg| EmailParser["Estrategia 2: Parser MIME / Mail\n(mailparser / msg-parser)"]
    EmailParser --> HeaderBody["Extracción de Asunto, Cuerpo y Metadatos"]
    HeaderBody --> RuleEngine
    
    %% Estrategia 3: OCR Tradicional
    Detector -->|PDF Escaneado / Imagen| OCRFallback["Estrategia 3: OCR Tradicional\n(Tesseract.js / OCR Engine)"]
    OCRFallback --> TextLayer
    
    RuleEngine --> OutputPayload["Generación de Metadatos Estructurados\n(Pedido, Albarán, Importe, Fechas, Proveedor)"]
    OutputPayload --> SideBySide["Visualización en Pantalla (Side-by-Side) para Validación JP"]
```

### Ventajas de la Arquitectura de Extracción:
1. **Rendimiento Ultrarrápido (< 200 ms):** El 90% de los documentos emitidos por ERPs (SAP, Navision, Oracle) ya contienen capas de texto digital, procesables instantáneamente con `pdf-parse` o `pdfjs`.
2. **Cero Costes de APIs Externas:** No requiere modelos de lenguaje de pago ni dependencias cloud obligatorias.
3. **Mantenibilidad y Plantillas por Cliente:** El motor de reglas permite definir expresiones regulares configurables por cliente (ej. Formato de pedido `4500XXXXXX` para cliente A, `OC-YYYY-XXXX` para cliente B).
4. **Fallback Transparente:** Si el documento no contiene texto vectorial o es una imagen escaneada, el sistema activa automáticamente el motor OCR.

---

# 6. Guía de Despliegue e Infraestructura

## 6.1 Requisitos Previos
- Docker Engine `>= 24.0.0` y Docker Compose `>= v2.20.0`
- Node.js `>= 20.x LTS`
- PostgreSQL `>= 16`
- Redis `>= 7.x`
- Almacenamiento compatible S3 (MinIO en local o AWS S3 / Azure Blob Storage en producción)

## 6.2 Variables de Entorno (`.env`)

```ini
# --- APLICACIÓN ---
NODE_ENV=production
PORT=4000
FRONTEND_URL=https://facturacion.applus.com

# --- SEGURIDAD ---
SESSION_SECRET=<valor aleatorio de al menos 32 bytes>
BOOTSTRAP_ADMIN_EMAIL=<correo del administrador inicial>
BOOTSTRAP_ADMIN_PASSWORD=<contraseña temporal de al menos 12 caracteres>

# --- BASE DE DATOS ---
DATABASE_URL=postgresql://<usuario>:<contraseña>@<host>:5432/<base>?sslmode=require

# --- REDIS & COLAS ---
REDIS_HOST=redis-cache
REDIS_PORT=6379
REDIS_PASSWORD=RedisSecret_2026!

# --- ALMACENAMIENTO DOCUMENTAL (S3 / MINIO) ---
STORAGE_ENDPOINT=s3.applus.com
STORAGE_BUCKET=sgtf-documents
STORAGE_ACCESS_KEY=MINIO_ACCESS_KEY
STORAGE_SECRET_KEY=MINIO_SECRET_KEY
STORAGE_USE_SSL=true

# --- MOTOR OCR / IA ---
OPENAI_API_KEY=sk-proj-xxxxxx
OCR_ENGINE=LLM_VISION # Opciones: TESSERACT | LLM_VISION | HYBRID
```

## 6.3 Procedimiento de Despliegue con Docker

1. **Clonar repositorio y preparar entorno:**
   ```bash
   git clone https://github.com/applus/sgtf-platform.git
   cd sgtf-platform
   cp .env.example .env
   ```

2. **Ejecutar migraciones y semillero de base de datos:**
   ```bash
   docker compose run --rm backend npm run migration:run
   docker compose run --rm backend npm run seed:run
   ```

3. **Iniciar los servicios en producción:**
   ```bash
   docker compose up -d --build
   ```

4. **Verificación de Salud (Healthchecks):**
   ```bash
   curl -f http://localhost:4000/api/v1/health
   # Retorna: { "status": "OK", "database": "connected", "redis": "connected" }
   ```
