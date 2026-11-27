# Flujo Operativo y Especificación Funcional · SGTF

## Sistema de Gestión y Trazabilidad de Facturación

---

## 1. Contexto y Objetivos del Proceso

El **SGTF** centraliza y asegura el ciclo integral de facturación entre los **Jefes de Proyecto (JP)**, los **Clientes** y el área de **Finanzas**, erradicando la dispersión en hojas de cálculo y correos aislados.

```mermaid
flowchart LR
    subgraph Entrada ["1. Generación y Envío"]
        E1["JP genera Prefactura (EXP-YYYY-NNNNN)"] --> E2["Envío formal a Cliente"]
    end

    subgraph Recepcion ["2. Gestión Documental & OCR"]
        R1["Cliente emite Pedido / Albarán"] --> R2["Carga Documental asistida"]
        R2 --> R3["Parseo Digital PDF (Extracción PO / Albarán)"]
    end

    subgraph Revision ["3. Control y Finanzas"]
        Rev1["Validación Técnica de JP"] --> Rev2["Envío formal a Finanzas"]
        Rev2 --> Rev3{"Auditoría de Finanzas"}
        Rev3 -- Rechazo --> RevReject["Devolución con motivo tipificado"]
        RevReject --> Rev1
        Rev3 -- Aprobación --> RevApprove["Emisión Factura ERP y Radicado"]
    end

    subgraph Cierre ["4. Cierre y Auditoría"]
        C1["Expediente Facturado y Radicado"]
        C2["Exportación Contable UTF-8 BOM"]
        C3["Historial inmutable de trazabilidad"]
    end

    Entrada --> Recepcion --> Revision --> Cierre
```

---

## 2. Máquina de Estados del Expediente

El ciclo de vida del expediente se rige por una **máquina de estados determinista** compuesta por 11 estados:

```mermaid
stateDiagram-v2
    [*] --> DRAFT : JP crea borrador

    DRAFT --> SENT_TO_CLIENT : Prefactura enviada a cliente
    SENT_TO_CLIENT --> PENDING_SUPPORTS : En espera de Pedido y Albarán

    PENDING_SUPPORTS --> IN_REVIEW : Soportes cargados (PDF Parser / Manual)
    IN_REVIEW --> PENDING_SUPPORTS : Requiere soportes complementarios
    IN_REVIEW --> SENT_TO_FINANCE : Datos e importes validados por JP

    SENT_TO_FINANCE --> IN_BILLING : Finanzas inicia procesamiento
    SENT_TO_FINANCE --> FINANCE_REJECTED : Discrepancia detectada (con motivo)
    IN_BILLING --> FINANCE_REJECTED : Inconsistencia contable

    FINANCE_REJECTED --> IN_REVIEW : JP subsana observaciones de Finanzas

    IN_BILLING --> INVOICED : Factura legal emitida en ERP
    INVOICED --> FILED : Radicación formal ante cliente
    FILED --> CLOSED : Ciclo culminado satisfactoriamente

    DRAFT --> CANCELLED : Anulación justificada
    PENDING_SUPPORTS --> CANCELLED : Anulación justificada
    IN_REVIEW --> CANCELLED : Anulación justificada
```

### Definición Detallada de Estados

| Estado | Etiqueta Visual | Descripción Operativa | Rol con Permiso |
| :--- | :--- | :--- | :--- |
| `DRAFT` | Borrador | Expediente recién creado. Se definen proyecto, cliente e importe estimado en USD. | JP, ADMIN |
| `SENT_TO_CLIENT` | Enviada a Cliente | Prefactura remitida formalmente al interlocutor de la zona. Inicia cómputo de SLA del cliente. | JP, ADMIN |
| `PENDING_SUPPORTS` | Pendiente Soportes | A la espera de que el cliente entregue la Orden de Compra (PO) y el Albarán (HES/Remisión). | JP, ADMIN |
| `IN_REVIEW` | En Revisión JP | Soportes documentales cargados. El JP revisa y completa datos técnicos obligatorios. | JP, ADMIN |
| `SENT_TO_FINANCE` | Enviada a Finanzas | Validación técnica completa. El expediente se bloquea para el JP y pasa a la cola de Finanzas. | JP, ADMIN |
| `IN_BILLING` | En Facturación | Finanzas toma el expediente para verificar requisitos fiscales y emitir la factura en el ERP. | FINANZAS, ADMIN |
| `FINANCE_REJECTED` | Rechazada Finanzas | Finanzas devuelve el expediente al JP indicando el motivo exacto de la inconsistencia. | FINANZAS, ADMIN |
| `INVOICED` | Facturada | Factura fiscal emitida. Se registra el número de factura y fecha formal. | FINANZAS, ADMIN |
| `FILED` | Radicada | Factura radicada ante el cliente. Se registra el código de radicado oficial. | FINANZAS, ADMIN |
| `CLOSED` | Cerrada | Proceso concluido. Queda disponible para consulta histórica y auditoría contable. | FINANZAS, ADMIN |
| `CANCELLED` | Anulada | Expediente descartado por cancelación comercial o error insubsanable. | JP, PMO, ADMIN |

---

## 3. Fases Funcionales Implementadas

### Fase 1: Gestor Documental de Soportes
- **Tipos de soporte admitidos:** `ALBARAN`, `PEDIDO`, `FACTURA_PDF`, `CORREO`, `ACTA`, `OTRO`.
- **Acciones:** Carga mediante Drag & Drop o explorador, previsualización interactiva en modal, descarga segura de archivos originales y eliminación con confirmación explícita.
- **Seguridad y compatibilidad:** Almacenamiento seguro en disco local (`uploads/documents`) o directorio `/tmp` en entornos serverless (Vercel).

### Fase 2: Lector Digital de PDF y Extracción Asistida
- **Motor `pdf-parse`:** Extrae texto de PDFs nativos generados por sistemas corporativos (SAP, Oracle, ERPs de clientes).
- **Heurísticas RegEx:** Detecta patrones de Pedido (PO: `4500...`, `PO-...`), Albarán (`ALB-...`, `HES...`, `REM...`), importes netos y fechas de recepción.
- **Flujo de confirmación (`ApplyExtractionModal`):** El usuario revisa en una ventana modal los valores detectados junto a su nivel de confianza y puede volcarlos directamente a la ficha del expediente con un solo clic.

### Fase 3: Monitor de SLAs, Bandeja de Finanzas y Exportación Contable
- **Cálculo dinámico de cuellos de botella (`sla.service.ts`):**
  - **Finanzas:** Alerta crítica si un expediente supera **48 horas hábiles** en `SENT_TO_FINANCE` o `IN_BILLING`.
  - **Rechazos:** Alerta prioritaria si un expediente en `FINANCE_REJECTED` supera **24 horas** sin atención del JP.
  - **Cliente:** Monitoreo de retrasos de clientes en `SENT_TO_CLIENT` (> 5 días).
- **Centro de Notificaciones en Navbar:** Menú desplegable interactivo con contador en tiempo real, alertas clasificadas por criticidad y acceso directo a la factura.
- **Exportación Contable UTF-8 BOM:** Generación de archivos CSV con cabecera BOM (`\uFEFF`) para compatibilidad directa con Microsoft Excel, SAP y herramientas contables, permitiendo filtrar por estado, cliente y fechas.

---

## 4. Matriz de Responsabilidades (RACI)

| Actividad / Etapa | JP | Finanzas | PMO / Gerencia | Admin |
| :--- | :---: | :---: | :---: | :---: |
| Alta de prefactura en USD | **R / A** | I | I | C |
| Carga de documentos y parseo PDF | **R** | I | I | C |
| Validación de datos técnicos y envío a Finanzas | **R / A** | I | I | C |
| Auditoría contable y aprobación en Finanzas | I | **R / A** | I | C |
| Devolución de expediente por inconsistencias | I | **R / A** | I | C |
| Emisión de factura ERP y radicado formal | I | **R / A** | I | C |
| Exportación de reportes y análisis de SLA | I | **R** | **A** | C |
| Gestión de usuarios y control de accesos | I | I | C | **R / A** |

*(**R**: Responsable, **A**: Aprobador, **C**: Consultado, **I**: Informado)*

---

## 5. Auditoría Inmutable y Trazabilidad

Cada transición de estado genera automáticamente un registro inmutable en `invoice_audit_events`:
- **Marca de tiempo:** Fecha y hora exacta con precisión de milisegundos.
- **Usuario responsable:** Correo y rol del usuario autenticado que ejecutó la acción.
- **Estado anterior y nuevo estado:** Transición aplicada.
- **Detalle estructurado (JSONB):** Motivo del rechazo de Finanzas, campos modificados o archivos adjuntados.
- **Historial visible:** Desplegado cronológicamente en la pestaña "Auditoría" del expediente para revisión de la jefatura o auditores externos.
