# Documento de Arquitectura Técnica del Sistema

## Sistema de Gestión y Trazabilidad de Facturación (SGTF)

---

## 1. Arquitectura Técnica Global

El sistema **SGTF** está concebido bajo una arquitectura escalable, modular y desacoplada, orientada al despliegue nativo en la nube (**Vercel Serverless Monorepo** y **PostgreSQL en Neon**). Se rige estrictamente por la **Guía Maestra de Desarrollo** (`AGENTS.md`), garantizando separación de responsabilidades, componentes menores a 300 líneas y cero alertas nativas (`alert/confirm`).

### 1.1 Diagrama de Contenedores y Componentes (C4 Container)

```mermaid
flowchart TB
    subgraph ClientLayer ["Capa Frontend (SPA Modular - React 19 + Vite + Tailwind CSS v4)"]
        Navbar["Navbar + Centro de Notificaciones SLA"]
        Sidebar["Sidebar de Navegación Dinámica con Contadores"]
        Pages["Páginas Modulares (Dashboard, Expedientes, Finanzas, Proyectos, Clientes, Reportes, Usuarios, Configuración)"]
        UIModals["Modales Accesibles (ApplyExtractionModal, ConfirmModal, InvoiceDialogs)"]
        ToastSystem["Sistema Global ToastProvider (useToast)"]
        APIClient["Cliente HTTP Centralizado (src/api.ts)"]
    end

    subgraph GatewayLayer ["Capa de Infraestructura y Enrutamiento (Vercel Serverless)"]
        VercelCDN["Vercel Edge Network / CDN"]
        VercelRewrites["Reglas de Reescritura (vercel.json)"]
        StaticFrontend["Frontend Bundle Estático (/frontend/dist)"]
        ServerlessHandler["Serverless Handler (/api/index.js)"]
    end

    subgraph BackendCore ["Capa Backend (Node.js 20+ Express 5 en TypeScript ESM)"]
        SecurityMW["Middlewares (CORS Dinámico, CSRF Origin Check, Rate Limit, Auth JWT)"]
        Routes["Rutas Modulares (auth, invoices, documents, dashboard/sla, users, reports)"]
        Services["Servicios de Dominio (pdf-parser.service, sla.service, export-csv)"]
        Domain["Reglas de Dominio (invoice.ts, access.ts, password.ts, session.ts)"]
        DBPool["Pool PostgreSQL Neon (pool.ts con SSL y límites serverless)"]
    end

    subgraph PersistenceLayer ["Capa de Persistencia (PostgreSQL en Neon AWS)"]
        DBTables[("Tablas: invoices, invoice_audit_events, app_users, user_identities, documents")]
        TempStorage[("Almacenamiento Temporal: /tmp en Serverless / uploads local")]
    end

    ClientLayer --> VercelCDN
    VercelCDN --> StaticFrontend
    VercelCDN --> VercelRewrites
    VercelRewrites --> ServerlessHandler
    ServerlessHandler --> SecurityMW
    SecurityMW --> Routes
    Routes --> Services
    Services --> Domain
    Domain --> DBPool
    Services --> TempStorage
    DBPool --> DBTables
```

---

## 2. Flujo de Datos y Eventos

### 2.1 Flujo de Ingesta Documental y Extracción Asistida (PDF Parser)

```mermaid
sequenceDiagram
    autonumber
    actor JP as Jefe de Proyecto
    participant UI as Frontend (SPA)
    participant API as Backend (Serverless /api)
    participant Parser as PDF Parser Service
    participant DB as Neon PostgreSQL
    actor FIN as Finanzas

    JP->>UI: Sube soporte en PDF (Albarán / Pedido)
    UI->>API: POST /api/v1/invoices/:id/documents (Multipart / Multer)
    API->>API: Almacena temporalmente en /tmp (Serverless seguro)
    API->>Parser: Ejecuta parsePdfDocument(buffer)
    Parser->>Parser: Extrae texto digital, regex heurístico (PO, Albarán, Importe, Fechas)
    Parser-->>API: Retorna Metadatos Extraídos (Score de confianza)
    API->>DB: Inserta registro en tabla documents
    API-->>UI: 201 Created { document, extractedMetadata }
    UI->>JP: Despliega ApplyExtractionModal con campos detectados
    JP->>UI: Confirma "Aplicar al Expediente"
    UI->>API: POST /api/v1/invoices/:id/documents/:docId/apply-extraction
    API->>DB: Actualiza campos en invoices y genera auditoría
    API-->>UI: 200 OK + Toast de confirmación

    JP->>UI: Clic en "Enviar a Finanzas"
    UI->>API: POST /api/v1/invoices/:id/transition (SENT_TO_FINANCE)
    API->>DB: Valida campos requeridos e inserta evento de auditoría
    API-->>UI: 200 OK (Estado: SENT_TO_FINANCE)

    Note over FIN,API: Monitoreo en tiempo real (SLA Service)
    FIN->>UI: Alerta visual en Campana de Notificaciones (Navbar)
    FIN->>UI: Abre Bandeja de Finanzas y filtra por prioridad
    FIN->>UI: Registra Factura legal y Radicado
    UI->>API: POST /api/v1/invoices/:id/transition (INVOICED / FILED)
    API->>DB: Actualiza estado y tiempos de ciclo
```

---

## 3. Estructura Real del Código del Proyecto

La estructura implementada cumple con la separación estricta entre Frontend, Backend y Despliegue:

```text
facturacion-ADRIAN/
├── api/                            # Entrypoint Serverless para Vercel
│   └── index.js                    # Handler ESM que delega en backend/dist/app.js
├── backend/
│   ├── src/
│   │   ├── auth/                   # Autenticación, JWT cookies, hashing scrypt y RBAC
│   │   │   ├── providers/          # Proveedores de identidad (local-password)
│   │   │   ├── auth.middleware.ts  # Middleware de sesión y validación de roles
│   │   │   ├── password.ts         # Funciones hash y verificación de contraseñas
│   │   │   └── session.ts          # Tokens JWT firmados con jose y cookies SameSite
│   │   ├── config/
│   │   │   └── env.ts              # Carga segura de variables de entorno (.env y cloud)
│   │   ├── db/
│   │   │   ├── bootstrap-admin.ts  # Inicialización de cuenta ADMIN
│   │   │   ├── migrate.ts          # Migrador de base de datos SQL
│   │   │   ├── pool.ts             # Pool PostgreSQL con SSL y optimización serverless
│   │   │   ├── schema.sql          # DDL de tablas y restricciones relacionales
│   │   │   └── seed.ts             # Datos iniciales y expedientes de demostración
│   │   ├── domain/                 # Lógica pura del negocio y validación
│   │   │   ├── access.ts           # Definición de roles (JP, FINANZAS, PMO, ADMIN)
│   │   │   └── invoice.ts          # Esquemas Zod, máquina de estados y mapeo de datos
│   │   ├── routes/                 # Controladores y endpoints REST
│   │   │   ├── auth.routes.ts      # Login, logout, sesión activa
│   │   │   ├── dashboard.routes.ts # Métricas KPI, alertas SLA y exportador CSV BOM
│   │   │   ├── documents.routes.ts # Subida, descarga, visor y extracción de PDFs
│   │   │   ├── invoices.routes.ts  # CRUD de expedientes y transiciones de estado
│   │   │   └── users.routes.ts     # Gestión de usuarios y asignación de roles
│   │   ├── services/               # Servicios de lógica especializada
│   │   │   ├── pdf-parser.service.ts # Lector digital de PDFs y expresiones regulares
│   │   │   └── sla.service.ts      # Cálculo dinámico de tiempos y alertas de cuello de botella
│   │   ├── app.ts                  # Configuración de Express, CORS, CSRF y middleware
│   │   └── server.ts               # Servidor HTTP para ejecución local
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── auth/                   # Estado de sesión y tipos de usuario autenticado
│   │   ├── components/
│   │   │   ├── common/             # Componentes compartidos y reutilizables
│   │   │   │   ├── ConfirmModal.tsx# Modal accesible de confirmación (reemplaza confirm())
│   │   │   │   └── Toast.tsx       # Sistema de toasts y notificaciones
│   │   │   └── layout/             # Shell visual y navegación
│   │   │       ├── MainLayout.tsx  # Layout unificado con sidebar y navbar
│   │   │       ├── Navbar.tsx      # Barra superior con fecha y usuario
│   │   │       ├── NotificationDropdown.tsx # Centro interactivo de notificaciones SLA
│   │   │       └── Sidebar.tsx     # Menú lateral con badges reactivos
│   │   ├── features/
│   │   │   ├── admin/              # Panel de administración de usuarios
│   │   │   └── invoices/           # Módulos específicos de expedientes
│   │   │       ├── ApplyExtractionModal.tsx # Modal de confirmación de extracción PDF
│   │   │       ├── InvoiceDialogs.tsx       # Diálogos de creación, edición y soporte
│   │   │       └── presentation.ts          # Formateadores de estado, moneda y fecha
│   │   ├── pages/                  # Vistas independientes de la aplicación
│   │   │   ├── ClientsPage.tsx     # Agrupación y métricas por cliente
│   │   │   ├── DashboardPage.tsx   # Panel ejecutivo de control, KPIs y monitor SLA
│   │   │   ├── FinancePage.tsx     # Bandeja de entrada especializada para Finanzas
│   │   │   ├── InvoicesPage.tsx    # Listado general de expedientes con filtros
│   │   │   ├── ProjectsPage.tsx    # Indicadores consolidados por proyecto
│   │   │   ├── ReportsPage.tsx     # Informes avanzados y exportador CSV con filtros
│   │   │   ├── SettingsPage.tsx    # Configuración de plataforma y divisa predeterminada
│   │   │   └── UsersPage.tsx       # Vista RBAC de gestión de usuarios
│   │   ├── types/
│   │   │   └── navigation.ts       # Enrutamiento interno y tipado de páginas
│   │   ├── api.ts                  # Cliente API con tipos e interfaces TypeScript
│   │   ├── App.tsx                 # Coordinador principal de páginas y modales
│   │   └── main.tsx                # Entrada React 19 con ToastProvider global
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
│
├── vercel.json                     # Configuración de despliegue en Vercel
├── package.json                    # Workspace monorepo raíz
├── Guia_Despliegue.md              # Manual de despliegue paso a paso
├── Variables_Entorno.md            # Catálogo de variables de entorno
└── Changelog.md                    # Registro de cambios por versión
```

---

## 4. Modelo de Datos Relacional (PostgreSQL)

```mermaid
erDiagram
    app_users ||--o{ user_identities : "tiene identidades"
    app_users ||--o{ invoices : "responsable JP / Finanzas"
    app_users ||--o{ invoice_audit_events : "ejecuta accion"
    invoices ||--o{ invoice_audit_events : "registra historial"
    invoices ||--o{ documents : "contiene soportes"

    app_users {
        uuid id PK
        string email UK
        string password_hash
        string full_name
        string role "JP | FINANZAS | PMO | ADMIN"
        boolean is_active
        int session_version
        timestamp created_at
        timestamp updated_at
    }

    user_identities {
        uuid id PK
        uuid user_id FK
        string provider
        string provider_subject
        timestamp created_at
    }

    invoices {
        uuid id PK
        string invoice_code UK "EXP-YYYY-NNNNN"
        string project_name
        string client_name
        string purchase_order_number "Pedido / PO"
        string delivery_note_number "Albaran / Remision"
        numeric amount "Importe"
        string currency "USD | EUR | COP"
        string supplier
        text work_description
        string zone
        string service_month "YYYY-MM"
        string concept
        string status "DRAFT .. CLOSED"
        string invoice_number "Numero Factura ERP"
        string tracking_number "Numero Radicado"
        timestamp created_at
        timestamp updated_at
    }

    invoice_audit_events {
        uuid id PK
        uuid invoice_id FK
        uuid user_id FK
        string action
        string previous_state
        string new_state
        jsonb details "Motivo rechazo / Cambios"
        timestamp created_at
    }

    documents {
        uuid id PK
        uuid invoice_record_id FK
        string document_type "ALBARAN | PEDIDO | FACTURA_PDF | CORREO | ACTA | OTRO"
        string original_filename
        string stored_filename
        string file_path
        string mime_type
        int file_size_bytes
        string processing_status "PENDING | PROCESSED | FAILED"
        jsonb extracted_metadata "PO, Albaran, Monto, Fechas"
        numeric ocr_confidence_score
        string uploaded_by
        timestamp created_at
    }
```

---

## 5. Medidas de Seguridad y Buenas Prácticas

1. **Gestión Segura de Sesiones:**
   - Tokens JWT firmados con clave simétrica `SESSION_SECRET` de al menos 48 bytes.
   - Almacenamiento en cookie `HttpOnly`, `SameSite: Strict` y flag `Secure: true` en entornos de producción.
2. **Protección CSRF y Validación de Origen:**
   - El middleware en `app.ts` valida que las peticiones mutables (`POST`, `PUT`, `PATCH`, `DELETE`) coincidan con el origen autorizado (`FRONTEND_URL`, subdominios `*.vercel.app` o mismo host).
3. **Manejo Centralizado de Errores:**
   - Formato estándar de respuesta JSON para toda la API:
     ```json
     {
       "success": false,
       "message": "Descripción amigable del error",
       "errorCode": "CODIGO_ERROR"
     }
     ```
4. **Almacenamiento Temporal Serverless:**
   - Carga segura de documentos en `os.tmpdir()` (`/tmp`) en entornos Vercel / Lambda, garantizando ejecución sin fallos por sistema de archivos de solo lectura.
5. **Divisa Predeterminada:**
   - USD (`$`) configurado como moneda estándar en toda la capa de dominio, base de datos y vistas del usuario, con opción de personalización desde la sección de Configuración.
