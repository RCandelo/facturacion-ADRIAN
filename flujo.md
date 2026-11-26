# PRD & Especificación Funcional: Sistema de Gestión y Trazabilidad de Facturación (SGTF)

---

# 1. Contexto del Problema y Justificación

## 1.1 Diagnóstico de la Situación Actual

Actualmente, el proceso de facturación involucra la interacción continua entre los **Jefes de Proyecto**, los **Clientes** y el área de **Finanzas**. La operativa se gestiona predominantemente mediante correos electrónicos dispersos, llamadas y hojas de cálculo locales, lo que genera una desconexión crítica en el flujo de información.

```mermaid
flowchart LR
    subgraph Actual ["Situación Actual (Manual / No Estructurada)"]
        direction TB
        A1["JP genera prefactura"] -->|Email manual| B1["Cliente responde con Pedido/Albarán"]
        B1 -->|Email / PDF adjunto| C1["JP recopila datos en Excel"]
        C1 -->|Email con adjuntos| D1["Finanzas emite factura en ERP"]
        D1 -->|Email / Físico| E1["Radicación ante Cliente"]
        style Actual fill:#ffebee,stroke:#c62828,stroke-width:2px
    end

    subgraph Impacto ["Impactos Negativos Identificados"]
        I1["Falta de trazabilidad y visibilidad en tiempo real"]
        I2["Dependencia de correos personales y riesgo de pérdida de documentos"]
        I3["Duplicidad de registros y errores de digitación"]
        I4["Desconocimiento del tiempo de permanencia por etapa (cuellos de botella)"]
        I5["Retrasos en el flujo de caja y aumento de DSO"]
    end

    Actual -.-> Impacto
```

## 1.2 Objetivos y Resultado Esperado

Implementar una **plataforma web centralizada y orientada a procesos** que actúe como la **única fuente de la verdad (Single Source of Truth)** para todo el ciclo de vida de facturación:

- **Trazabilidad 360°:** Registro inmutable de cada acción, usuario responsable, fecha y tiempo transcurrido en cada etapa.
- **Gestión Documental Integrada:** Almacenamiento seguro y previsualización de pedidos, albaranes, correos (.eml/.msg) y facturas.
- **Automatización Documental:** Captura inteligente y validación asistida mediante OCR / IA de datos provenientes de adjuntos.
- **Eficiencia y Calidad del Dato:** Eliminación de duplicidades y reducción de rechazos por inconsistencias entre lo pactado y lo facturado.
- **Analítica y Control de SLAs:** Monitoreo en tiempo real de cuellos de botella y tiempos de ciclo.

---

# 2. Actores y Matriz de Responsabilidades (RACI)

| Rol                           |                                       R - Responsable                                       |                   A - Aprobador                   |         C - Consultado         |             I - Informado             |
| :---------------------------- | :-----------------------------------------------------------------------------------------: | :-----------------------------------------------: | :----------------------------: | :-----------------------------------: |
| **Jefe de Proyecto (JP)**     | Creación de prefactura, gestión con cliente, carga de albaranes y complementación de datos. |         Validación de soportes recibidos.         |  Finanzas ante discrepancias.  | Notificaciones de emisión de factura. |
| **Área de Finanzas**          |        Emisión contable, registro de número de factura, radicación formal y fechas.         | Aprobación/Rechazo de expedientes de facturación. | JP en caso de datos faltantes. |         Reportes a Gerencia.          |
| **Líder PMO / Gerencia**      |              Seguimiento de indicadores globales y desbloqueo de excepciones.               |  Aprobación de cancelaciones o renegociaciones.   |         JP y Finanzas.         |     Dashboards ejecutivos y KPIs.     |
| **Administrador del Sistema** |         Mantenimiento de catálogos, clientes, centros de costo y reglas de negocio.         |       Configuración de permisos y usuarios.       |          Soporte TI.           |          Logs de auditoría.           |

---

# 3. Ciclo de Vida y Máquina de Estados del Expediente

El expediente transita por estados controlados mediante una máquina de estados determinista:

```mermaid
stateDiagram-v2
    [*] --> BORRADOR : JP Inicia Creación
    BORRADOR --> ENVIADA_CLIENTE : Prefactura enviada a cliente
    ENVIADA_CLIENTE --> PENDIENTE_SOPORTES : En espera de Pedido y Albarán

    PENDIENTE_SOPORTES --> EN_REVISION_JP : Soportes cargados (Manual u OCR/IA)
    EN_REVISION_JP --> PENDIENTE_SOPORTES : Requiere soportes complementarios
    EN_REVISION_JP --> ENVIADO_FINANZAS : Información validada y completada

    ENVIADO_FINANZAS --> EN_FACTURACION : Finanzas toma el expediente
    ENVIADO_FINANZAS --> RECHAZADO_FINANZAS : Discrepancia o error detectado
    RECHAZADO_FINANZAS --> EN_REVISION_JP : JP subsana observaciones de Finanzas

    EN_FACTURACION --> FACTURADO : Factura emitida (Número y fecha)
    FACTURADO --> RADICADO : Radicado formal registrado
    RADICADO --> CERRADO : Ciclo Finalizado

    BORRADOR --> ANULADO : Cancelación justificada
    PENDIENTE_SOPORTES --> ANULADO : Cancelación justificada
```

---

# 4. Flujo Operativo Detallado Paso a Paso

```mermaid
flowchart TD
    Start(["Inicio: Hito Cumplido"]) --> Step1["Etapa 1: JP crea Prefactura en Plataforma"]
    Step1 --> Step2["Etapa 2: JP envía prefactura al encargado de la zona"]
    Step2 --> Step3{"Etapa 3: ENcargado responde con Pedido/Albarán"}

    Step3 -->|Vía A: Carga Asistida| OcrPipeline["Módulo Lector PDF / Extrae datos del PDF/Correo"]
    Step3 -->|Vía B: Ingreso Manual| ManualForm["JP digita datos manualmente"]

    OcrPipeline --> Step4["Etapa 4: JP valida y complementa campos requeridos"]
    ManualForm --> Step4

    Step4 --> RulesCheck{"¿Cumple validaciones de integridad?"}
    RulesCheck -- No --> Step4
    RulesCheck -- Sí --> Step5["Etapa 5: Envío formal a Finanzas"]

    Step5 --> Step6{"Etapa 6: Finanzas audita expediente"}
    Step6 -- Inconsistencias --> StepReject["Rechazo con motivo y notificación a JP"]
    StepReject --> Step4

    Step6 -- Conforme --> StepFacturar["Registro de Factura ERP"]
    StepFacturar --> StepRadicar["Registro de Radicado Oficial"]
    StepRadicar --> Step7(["Etapa 7: Cierre y Trazabilidad Completa"])
```

### Detalle de las Etapas:

### Etapa 1: Creación de la Prefactura

- El JP registra la información base: Código/Nombre del Proyecto, Cliente, Centro de Costos, Moneda, Importe estimado, Responsable y Fecha.
- El sistema asigna un identificador único correlativo (ej. `EXP-2026-00104`).

### Etapa 2: Envío al Cliente

- El JP marca el envío formal de la propuesta/prefactura al cliente, iniciando el temporizador de SLA de respuesta del cliente.

### Etapa 3: Recepción de Información y Soportes del Cliente

El cliente proporciona:

- **Número de Pedido (PO):** Orden de compra emitida por el cliente.
- **Número de Albarán / Hoja de Entrada (HES):** Documento de entrega o aceptación del servicio.
- **Adjuntos de soporte:** Correos electrónicos (`.eml`, `.msg`), actas de entrega en PDF y remisiones.

**Estrategia de Captura Flexible y Desacoplada:**

1. **Lector de PDF Nativo / Parseo de Texto Digital (Estrategia Principal - Rápida y Local):**
   - Para PDFs generados por ERPs/sistemas del cliente (PDF con capa de texto digital).
   - Extrae el texto directamente sin consumo de APIs externas ni costo computacional.
   - Aplica patrones de expresiones regulares (Regex) y plantillas por tipo de cliente para capturar Pedido, Albarán, Fechas e Importes con 100% de fidelidad.
2. **Lector de Correos (`.eml` / `.msg`):**
   - Parsea encabezados (De, Para, Asunto, Fecha) y cuerpo del correo buscando números de pedido y albarán.
3. **OCR Tradicional (Solo para PDFs escaneados / imágenes):**
   - Fallback para documentos digitalizados físicamente sin capa de texto embebida.
4. **Captura Manual / Validación Humana:**
   - En cualquier escenario, el usuario visualiza el documento en el visor integrado y puede confirmar o ajustar los campos en pantalla.

### Etapa 4: Consolidación y Complementación de Datos

El JP completa la ficha técnica con los campos obligatorios del negocio:

- **Proyecto:** Identificador y nombre formal.
- **Albarán:** Código oficial de entrega.
- **Pedido:** Código de Orden de Compra del cliente.
- **Importe / Monto:** Valor neto e impuestos calculados.
- **Proveedor:** Entidad prestadora del servicio.
- **Detalle de los Trabajos:** Descripción clara y concisa de las actividades ejecutadas.
- **Recepción:** Fecha y registro del receptor del servicio.
- **Zona:** Ubicación geográfica / delegación operativa.
- **Mes:** Período de ejecución contable/operativo.
- **Concepto:** Categoría del servicio prestado.

### Etapa 5: Envío a Finanzas

- Validación automática de sumas y obligatoriedad de adjuntos.
- Al confirmar, el expediente se bloquea para el JP y pasa automáticamente a la bandeja de trabajo de Finanzas.

### Etapa 6: Facturación y Radicación (Área de Finanzas)

Finanzas analiza el expediente:

- **Opción A (Aprobación):**
  - Ingresa al ERP corporativo, emite la factura legal y registra en la plataforma:
    - **Número de Factura:** Identificador fiscal único.
    - **Fecha de Facturación:** Fecha de emisión fiscal.
    - **Fecha de Recepción de Factura:** Fecha de confirmación.
    - **Número de Radicado:** Código de radicación ante el portal del cliente o mesa de partes.
    - **Fecha de Radicación:** Inicio del conteo para vencimiento de pago.
- **Opción B (Rechazo / Devolución):**
  - Selecciona causa tipificada (_Monto no coincide_, _Albarán vencido_, _Falta firma_) + comentario detallado.
  - El expediente regresa a la bandeja del JP con estado `RECHAZADO_FINANZAS` y alerta prioritaria.

### Etapa 7: Cierre y Disponibilidad para Auditoría

- El registro pasa a `RADICADO` / `CERRADO`.
- Permanece accesible para consultas históricas, auditorías contables y métricas de rendimiento.

---

# 5. Especificación del Modelo de Datos Funcional

| Campo                     | Tipo de Dato                     | Obligatorio |  Responsable de Entrada   | Etapa de Registro |
| :------------------------ | :------------------------------- | :---------: | :-----------------------: | :---------------: |
| `id`                      | UUID / Autonumérico              |     Sí      |          Sistema          |      Etapa 1      |
| `codigo_expediente`       | String (Formato`EXP-YYYY-NNNNN`) |     Sí      |          Sistema          |      Etapa 1      |
| `proyecto`                | String / Catálogo                |     Sí      |     Jefe de Proyecto      |      Etapa 1      |
| `cliente`                 | String / Catálogo                |     Sí      |     Jefe de Proyecto      |      Etapa 1      |
| `pedido` (PO)             | String                           |     Sí      |         JP / OCR          |      Etapa 3      |
| `albaran` (HES/Remisión)  | String                           |     Sí      |         JP / OCR          |      Etapa 3      |
| `importe`                 | Decimal(14,2)                    |     Sí      |         JP / OCR          |    Etapa 1 / 4    |
| `proveedor`               | String                           |     Sí      |     Jefe de Proyecto      |      Etapa 4      |
| `detalle_trabajos`        | Text                             |     Sí      |     Jefe de Proyecto      |      Etapa 4      |
| `fecha_recepcion`         | Date                             |     Sí      |     Jefe de Proyecto      |      Etapa 4      |
| `zona`                    | String / Catálogo                |     Sí      |     Jefe de Proyecto      |      Etapa 4      |
| `mes_servicio`            | String (YYYY-MM)                 |     Sí      |     Jefe de Proyecto      |      Etapa 4      |
| `concepto`                | String / Catálogo                |     Sí      |     Jefe de Proyecto      |      Etapa 4      |
| `estado_expediente`       | Enum                             |     Sí      | Sistema / Máquina Estados |     Continuo      |
| `numero_factura`          | String                           |     Sí      |         Finanzas          |      Etapa 6      |
| `fecha_facturacion`       | Date                             |     Sí      |         Finanzas          |      Etapa 6      |
| `fecha_recepcion_factura` | Date                             |     Sí      |         Finanzas          |      Etapa 6      |
| `numero_radicado`         | String                           |     Sí      |         Finanzas          |      Etapa 6      |
| `fecha_radicacion`        | Date                             |     Sí      |         Finanzas          |      Etapa 6      |
| `responsable_jp`          | User ID                          |     Sí      |    Sistema / Asignado     |      Etapa 1      |
| `responsable_finanzas`    | User ID                          |     No      |    Sistema / Finanzas     |      Etapa 6      |

---

# 6. Módulo de Trazabilidad y Auditoría

Cada cambio o transición registra un evento inmutable con la siguiente estructura:

```text
[08/10/2026 10:00:15] - USUARIO: Carlos Rodríguez (JP)
ACCIÓN: Creación de Prefactura
ESTADO: BORRADOR -> ENVIADA_CLIENTE
DETALLES: Proyecto "Mantenimiento Planta Norte", Importe: 24,500.00 EUR

[08/10/2026 14:22:10] - USUARIO: Carlos Rodríguez (JP)
ACCIÓN: Carga de Soportes Documentales (OCR Asistido)
ESTADO: PENDIENTE_SOPORTES -> EN_REVISION_JP
ARCHIVOS ADJUNTOS: "Albaran_88421.pdf" (Score OCR: 98%), "Correo_Aprobacion.msg"
METADATOS: Pedido: 450091823, Albarán: ALB-88421

[09/10/2026 09:15:00] - USUARIO: Carlos Rodríguez (JP)
ACCIÓN: Envío a Finanzas
ESTADO: EN_REVISION_JP -> ENVIADO_FINANZAS
TIEMPO EN ETAPA JP: 23 horas 15 minutos

[09/10/2026 15:30:40] - USUARIO: Laura Martínez (Finanzas)
ACCIÓN: Registro de Facturación y Radicado
ESTADO: EN_FACTURACION -> FACTURADO / RADICADO
DATOS REGISTRADOS: Factura: F-2026-08492, Radicado: RAD-CL-99210
TIEMPO EN FINANZAS: 6 horas 15 minutos
TIEMPO TOTAL CICLO: 1 día 5 horas 30 minutos
```

---

# 7. Indicadores de Gestión y Control (KPIs)

| Indicador                             | Definición / Fórmula                                                                              | Objetivo / Meta          |
| :------------------------------------ | :------------------------------------------------------------------------------------------------ | :----------------------- |
| **Tiempo de Ciclo Total (Lead Time)** | $\text{Fecha Radicación} - \text{Fecha Creación Prefactura}$                                      | $\le 10$ días calendario |
| **Tiempo de Respuesta Cliente**       | $\text{Fecha Recepción Soportes} - \text{Fecha Envío a Cliente}$                                  | $\le 5$ días             |
| **Tiempo de Procesamiento Finanzas**  | $\text{Fecha Emisión Factura} - \text{Fecha Recepción en Finanzas}$                               | $\le 48$ horas hábiles   |
| **Tasa de Rechazo de Expedientes**    | $\frac{\text{Expedientes Rechazados por Finanzas}}{\text{Total Expedientes Enviados}} \times 100$ | $< 5\%$                  |
| **Volumen Facturado vs Pipeline**     | Sumatoria de importes por estado en período seleccionado                                          | Visibilidad 100%         |
