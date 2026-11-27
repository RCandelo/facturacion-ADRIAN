# Registro de Cambios (Changelog) · SGTF

Todos los cambios notables en este proyecto están documentados en este archivo.

---

## [1.3.0] - 2026-11-27
### Agregado
- **Soporte de Despliegue en Vercel:**
  - Configuración serverless unificada en `vercel.json` con rewrites para API y frontend SPA.
  - Entrypoint serverless `api/index.js` para ejecutar el backend Express en Vercel Node runtime.
  - Almacenamiento temporal compatible con serverless (`os.tmpdir()`) en el gestor de documentos para evitar errores en sistemas de archivos de solo lectura.
  - Detección automática y flexible de orígenes para CORS y CSRF (`*.vercel.app`, mismo host y `FRONTEND_URL`).
  - Documentación obligatoria de despliegue: [Guia_Despliegue.md](file:///c:/Users/ricar/Desktop/Desarrollos/Nueva%20carpeta%20(2)/facturacion-ADRIAN/Guia_Despliegue.md) y [Variables_Entorno.md](file:///c:/Users/ricar/Desktop/Desarrollos/Nueva%20carpeta%20(2)/facturacion-ADRIAN/Variables_Entorno.md).
- **Centro de Notificaciones Funcional:**
  - Integración del menú desplegable `NotificationDropdown` en el Navbar.
  - Consulta en tiempo real de alertas SLA y facturas rechazadas.
  - Marcado masivo e individual como leídas y acceso directo a la factura seleccionada.

---

## [1.2.0] - 2026-11-27
### Agregado
- **Fase 3: Exportación Avanzada y Monitoreo SLA:**
  - Exportador CSV con soporte UTF-8 BOM para apertura nativa en Excel sin problemas de tildes o caracteres especiales.
  - Filtros avanzados de exportación por estado, cliente y rango de fechas.
  - Panel visual de monitoreo de SLAs en el Dashboard (control de demoras en Finanzas, Jefatura y Clientes).
- **Configuración de Moneda Predeterminada:**
  - Selector de divisa en la página de Configuración con persistencia en localStorage y valor por defecto USD (`$`).

---

## [1.1.0] - 2026-11-27
### Agregado
- **Fase 2: Extracción Automática Digital de PDF:**
  - Servicio `pdf-parser.service.ts` con heurísticas de extracción de Pedido (PO), Albarán, Importe y Fechas.
  - Modal accesible `ApplyExtractionModal` para previsualizar y aplicar metadatos extraídos con un clic.
- **Fase 1: Gestión Documental de Expedientes:**
  - Tabla `documents` en base de datos PostgreSQL.
  - Carga, descarga segura, visor integrado y eliminación de archivos de soporte.
- **Modularización del Frontend:**
  - Eliminación de la vista monolítica unificada.
  - Separación en páginas independientes: Dashboard, Expedientes, Finanzas, Proyectos, Clientes, Reportes, Usuarios y Configuración.
  - Sistema global de alertas Toast y modales de confirmación accesibles (eliminando completamente `alert()` y `confirm()`).

---

## [1.0.0] - 2026-11-26
### Agregado
- Versión base del sistema SGTF: gestión de prefacturas, transiciones de estado, autenticación local basada en roles y base de datos PostgreSQL.
