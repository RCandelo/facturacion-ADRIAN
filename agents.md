# Guía Maestra de Desarrollo (Reglas del Proyecto)

## Objetivo
Todos los proyectos deben desarrollarse con una arquitectura escalable, mantenible y fácil de entender. La prioridad es la calidad del código, la separación de responsabilidades y la facilidad de mantenimiento a largo plazo.

---

## 1. Principios Generales

### Modularidad
* Todo debe construirse mediante módulos independientes.
* Cada módulo debe tener una única responsabilidad.
* Evitar archivos excesivamente grandes (máximo 300 líneas cuando sea posible).
* Favorecer componentes y utilidades reutilizables.

### Legibilidad
* El código debe ser fácil de leer y entender.
* Los nombres de archivos, clases, métodos y variables deben ser descriptivos.
* Evitar abreviaciones innecesarias.
* Mantener consistencia estricta en convenciones de nombres.

### Mantenibilidad
* Priorizar claridad sobre rapidez de implementación.
* Evitar duplicación de código.
* Centralizar configuraciones y constantes.
* Seguir principios SOLID cuando sea posible.
* Pensar siempre en el desarrollador que mantendrá el código dentro de 6 meses.

---

## 2. Arquitectura Técnica

### Separación Estricta Frontend y Backend
Debe existir una división clara entre:
* **Frontend**
* **Backend**
* **Infraestructura**
* **Base de datos**

*Nunca combinar lógica de negocio con componentes visuales.*

### Backend (Python)
Arquitectura en capas (Clean Architecture / MVC adaptado):

```text
backend/
├── controllers/    # Reciben solicitudes HTTP, validan parámetros básicos y delegan a services
├── services/       # Contienen toda la lógica de negocio y reglas de dominio
├── repositories/   # Acceso y consultas a la base de datos (SQLAlchemy / ORM)
├── models/         # Definición de entidades de datos y esquemas de BD
├── routes/         # Definición de endpoints y enrutamiento
├── middlewares/    # Autenticación, autorización, logging, manejo centralizado de excepciones
├── validators/     # Esquemas de validación de entrada/salida (Pydantic)
├── config/         # Variables de entorno y configuración centralizada
├── utils/          # Utilidades y funciones compartidas
└── tests/          # Pruebas unitarias y de integración
```

#### Manejo de Errores en Backend
* Manejo centralizado mediante middleware / exception handlers.
* Respuestas homogéneas en formato estándar:
  ```json
  {
    "success": false,
    "message": "Descripción amigable del error",
    "errorCode": "ERROR_CODE"
  }
  ```
* Logs estructurados.

### Frontend (React + Tailwind CSS)
Estructura modular y desacoplada:

```text
frontend/
├── src/
│   ├── pages/        # Vistas principales/páginas de la aplicación
│   ├── components/   # Componentes visuales reutilizables (DataTable, Modal, Toast, FormField, etc.)
│   ├── layouts/      # Plantillas de layout (Sidebar, Navbar, MainLayout)
│   ├── services/     # Clientes de API y llamadas HTTP centralizadas
│   ├── hooks/        # Custom hooks para lógica y estado reutilizable
│   ├── stores/       # Manejo de estado global (Zustand / Context)
│   ├── routes/       # Configuración de enrutamiento y definición de URLs
│   ├── utils/        # Funciones de ayuda y formato
│   └── styles/       # Estilos globales y tokens de diseño
└── public/
```

#### Estructura de URLs, Enrutamiento Semántico y Subcarpetas
* **ESTRICTAMENTE PROHIBIDO:**
  * Aplicaciones donde toda la navegación ocurra en la URL raíz (`/`) sin reflejar la ubicación en la barra de direcciones del navegador.
  * Ocultar la jerarquía de navegación tras vistas monolíticas o pantallas sin URL propia.
* **OBLIGATORIO (Estructura Jerárquica de URLs):**
  Toda aplicación debe estructurar su navegación siguiendo la jerarquía estándar:
  ```text
  [PROTOCOLO]://[SUBDOMINIO].[DOMINIO].[TLD]/[SUBCARPETA]/[PÁGINA_O_RECURSO]
  Ejemplo: https://app.minegocio.com/expedientes/detalle
           https://app.minegocio.com/finanzas/bandeja
           https://app.minegocio.com/reportes/exportar
           https://app.minegocio.com/configuracion/general
  ```
  1. **Protocolo:** `https://` obligatorio en producción.
  2. **Dominio / Subdominio:** Identificador de la aplicación o entorno (`app.`, `admin.`, etc.).
  3. **Subcarpeta (Categoría / Módulo Funcional):** Representa el módulo o sección funcional principal (ej. `/expedientes`, `/finanzas`, `/reportes`, `/proyectos`, `/usuarios`, `/configuracion`).
  4. **Página / Subpágina (Recurso o Acción Específica):** Representa la vista específica, ficha de detalle, formulario o acción concreta (ej. `/expedientes/nuevo`, `/expedientes/:id`, `/finanzas/bandeja`, `/reportes/exportar`, `/configuracion/general`).
* **Sincronización de Navegación (Deep Linking y Persistencia):**
  * La URL en el navegador debe sincronizarse en cada cambio de sección o apertura de expedientes (`window.history.pushState` / enrutador).
  * El usuario debe poder copiar la URL completa con su subcarpeta/subpágina y compartirla, abriendo exactamente la misma vista al abrir el enlace.
  * Compatibilidad obligatoria con los botones **Atrás** y **Adelante** del navegador (`popstate`).

#### Experiencia de Usuario (UI/UX)
* **ESTRICTAMENTE PROHIBIDO:** `alert()`, `confirm()`, `prompt()`.
* **OBLIGATORIO:**
  * Toasts para notificaciones informativas/éxito/error.
  * Modales accesibles y confirmaciones explícitas para acciones destructivas.
  * Indicadores de carga (Spinners / Skeletons) durante operaciones asíncronas.
  * Manejo visual claro de errores y validaciones de formularios en línea.
  * Feedback inmediato ante cualquier acción del usuario.

---

## 3. Reutilización de Código (Regla de Oro)

Antes de crear una nueva función, componente, servicio o módulo, **verificar si ya existe una implementación reutilizable**.

* **Preguntas obligatorias antes de programar:**
  1. ¿Ya existe algo similar en el proyecto?
  2. ¿Puede ampliarse la solución actual sin romper la existente?
  3. ¿Puede convertirse en un componente reutilizable?
  4. ¿Puede convertirse en una utilidad compartida?
* **Componentes base obligatorios para reutilizar:**
  * `DataTable` (paginación, filtros, ordenamiento)
  * `Modal` (confirmaciones, formularios emergentes)
  * `Toast` (notificaciones de sistema)
  * `Loading` (spinners y skeletons)
  * `FormField` (inputs estandarizados con validación)
  * `SearchBar` (búsqueda y filtros rápidos)
* **Servicios:** Centralizar todas las llamadas API en `services/`, nunca repetir `fetch`/`axios` inline en componentes visuales.

---

## 4. Estándares de Código y Seguridad

* **Funciones:** Pequeñas, específicas y con una sola responsabilidad.
* **Archivos:** Mantenerlos por debajo de 300 líneas cuando sea posible.
* **Comentarios:** Solo cuando agreguen valor real o expliquen decisiones de negocio no obvias. No comentar código obvio.
* **Seguridad:**
  * Validar y sanitizar todas las entradas (Pydantic / Zod).
  * Nunca hardcodeaer credenciales ni secretos; usar `.env`.
  * Control de acceso basado en roles (RBAC).

---

## 5. Documentación y Entregables Obligatorios

Todo proyecto debe incluir y mantener actualizados los siguientes documentos:
1. `README.md`: Visión general, instalación y arranque rápido.
2. `Arquitectura_Tecnica.md`: Diagramas lógicos, componentes, servicios, dependencias y flujo de datos.
3. `Guia_Usuario.md`: Descripción funcional, casos de uso, pantallas y flujos paso a paso.
4. `Guia_Despliegue.md`: Requisitos, instalación, configuración, variables de entorno y pasos de producción.
5. `Variables_Entorno.md`: Catálogo documentado de variables de entorno requeridas.
6. `Changelog.md`: Registro de versiones y cambios implementados.
7. `Documentación API`: Endpoints, métodos, parámetros y ejemplos de respuesta (OpenAPI / Swagger).

---

## 6. Prioridad de Desarrollo
1. **Claridad**
2. **Mantenibilidad**
3. **Reutilización**
4. **Escalabilidad**
5. **Velocidad de implementación**