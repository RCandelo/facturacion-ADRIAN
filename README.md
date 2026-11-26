# SGTF · Sistema de Gestión y Trazabilidad de Facturación

MVP de gestión de prefacturas y expedientes: panel de indicadores, alta de borradores, bandeja de expedientes, validación de transiciones de estado y registro de auditoría. El frontend está construido con React, Vite y Tailwind CSS; la API, con Express y TypeScript; los datos se guardan en PostgreSQL.

## Requisitos

- Node.js 20 o superior
- Docker Desktop con Docker Compose, o PostgreSQL 16 disponible localmente

## Inicio local

1. Copia `.env.example` como `.env`, configura `DATABASE_URL` y genera `SESSION_SECRET` con `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`.
2. Inicia PostgreSQL con `docker compose up -d db` si no usarás una instancia remota.
3. Instala dependencias con `npm install`.
4. Crea el esquema con `npm run db:migrate`.
5. Define temporalmente `BOOTSTRAP_ADMIN_EMAIL` y `BOOTSTRAP_ADMIN_PASSWORD` en `.env`; la contraseña debe tener al menos 12 caracteres.
6. Ejecuta `npm run db:bootstrap-admin` y luego elimina las variables `BOOTSTRAP_ADMIN_*` del `.env`.
7. (Opcional) Inserta expedientes de ejemplo con `npm run db:seed`.
8. Inicia API y frontend con `npm run dev`.

Abre <http://localhost:5173>. La API queda disponible en <http://localhost:4000/api/v1>; Vite reenvía `/api` al backend. Para otro host de API en desarrollo, define `API_PROXY_TARGET` en `.env`; `VITE_API_URL` permite cambiar el prefijo del API usado por el frontend.

`npm run build` compila y valida ambos proyectos; `npm test` ejecuta las pruebas del dominio en backend. El healthcheck de API está en `/api/v1/health`.

## Autenticación y usuarios

La sesión usa una cookie HttpOnly, SameSite Strict y firmada con `SESSION_SECRET`. La contraseña se guarda con hash scrypt; el registro público está deshabilitado. Para crear la primera cuenta, usa las variables temporales de bootstrap y el comando `npm run db:bootstrap-admin`; no dejes esas variables configuradas después.

El usuario ADMIN puede crear cuentas, cambiar contraseñas y roles, y activar o desactivar usuarios desde la sección Usuarios. Los roles son `JP`, `FINANZAS`, `PMO` y `ADMIN`; la API aplica los permisos y conserva al menos un ADMIN activo. El endpoint `/api/v1/health` queda público; las demás rutas requieren sesión.

El inicio local está aislado como proveedor de autenticación; la sesión y los roles dependen del usuario interno de la aplicación. `user_identities` permite agregar más adelante un proveedor externo como Microsoft Entra y vincularlo por emisor y subject estable, sin confiar en una coincidencia de correo para asociar cuentas.

## Organización del código

- `backend/src/server.ts` inicia el servidor y `backend/src/app.ts` configura Express.
- `backend/src/auth/` gestiona contraseñas, sesiones y autorización; `backend/src/routes/` agrupa endpoints por área.
- `backend/src/domain/` mantiene validaciones, estados, transformaciones y permisos del dominio.
- `backend/src/db/` contiene la conexión, el esquema y los procesos de migración y sembrado.
- `frontend/src/auth/` implementa el inicio de sesión y mantiene los datos de sesión.
- `frontend/src/features/admin/` contiene la pantalla para gestionar las cuentas de usuario.
- `frontend/src/App.tsx` coordina la pantalla y el estado; `frontend/src/components/` contiene componentes compartidos.
- `frontend/src/features/invoices/` agrupa la tabla, los diálogos y la presentación específica de expedientes; `frontend/src/api.ts` centraliza las llamadas HTTP y sus tipos.

## Flujo disponible

- Crear una prefactura como borrador y asignar un código `EXP-AAAA-NNNNN`.
- Buscar expedientes por código, cliente o proyecto; filtrar por etapa desde el panel.
- Consultar datos del expediente y avanzar por el flujo de estados documentado.
- Validar los campos mínimos antes del envío a Finanzas y exigir un motivo de devolución.
- Registrar número y fecha de factura/radicación desde la bandeja de Finanzas.
- Consultar métricas agregadas y conservar cada alta o transición en `audit_logs`.

Las migraciones se mantienen en `backend/src/db/schema.sql`. El sembrado solo agrega datos si la tabla está vacía.

## Alcance del MVP

La gestión de adjuntos y OCR, las notificaciones, los informes avanzados y la monitorización de SLAs quedan para siguientes iteraciones. Antes de exponer la aplicación en producción, configura HTTPS, una clave `SESSION_SECRET` fuerte y controles operativos acordes al entorno.
# facturacion-ADRIAN
