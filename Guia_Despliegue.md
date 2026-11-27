# Guía Maestra de Despliegue · SGTF

## Sistema de Gestión y Trazabilidad de Facturación

Esta guía documenta los métodos de instalación, puesta en marcha y despliegue del sistema **SGTF**, tanto para entornos de **Producción Serverless en Vercel** como para **Ejecución Local con Docker o Node.js**.

---

## 1. Requisitos Previos Generales

- **Node.js:** Versión 20.x o superior.
- **Gestor de paquetes:** `npm` versión 10 o superior.
- **Base de Datos:** PostgreSQL versión 15 o 16 (recomendado en la nube: [Neon](https://neon.tech)).
- **Herramienta Git:** Instalada y configurada en el sistema.

---

## 2. Despliegue en Producción (Vercel Serverless)

La arquitectura de producción unifica el frontend compilado (SPA) y el backend Express dentro de una Serverless Function de Vercel bajo el mismo dominio (`https://<tu-app>.vercel.app`), eliminando problemas de CORS entre dominios distintos.

### 2.1 Variables de Entorno Requeridas en Vercel

Configura las siguientes variables en **Project Settings > Environment Variables** de tu proyecto en Vercel:

| Variable | Valor Recomendado | Entornos | Descripción |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | `production` | Production, Preview | Activa cookies `Secure: true` y optimizaciones de producción. |
| `DATABASE_URL` | `postgresql://...neon.tech/neondb?sslmode=require` | Production, Preview | Cadena de conexión con pooler y SSL de Neon. |
| `SESSION_SECRET` | Cadena aleatoria de 48+ bytes en base64url | Production, Preview | Llave criptográfica para firma de sesiones JWT. |
| `FRONTEND_URL` | *(Opcional)* `https://<tu-app>.vercel.app` | Production | Origen explícito para validación estricta de CORS. |

> [!TIP]
> Puedes generar un `SESSION_SECRET` seguro ejecutando en terminal:
> ```bash
> node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
> ```

---

### 2.2 Despliegue mediante GitHub (Recomendado)

1. **Subir los cambios a GitHub:**
   ```bash
   git add .
   git commit -m "feat: preparar proyecto para despliegue en Vercel"
   git push origin main
   ```
2. **Crear el proyecto en Vercel:**
   - Entra a [vercel.com/new](https://vercel.com/new).
   - Selecciona tu repositorio `facturacion-ADRIAN`.
   - **Framework Preset:** `Vite` (o `Other`).
   - **Root Directory:** `./` (dejar la raíz del repositorio).
   - El archivo `vercel.json` incluido en el proyecto configurará automáticamente:
     - **Build Command:** `npm run build`
     - **Output Directory:** `frontend/dist`
3. **Cargar Variables de Entorno:**
   - Agrega `DATABASE_URL`, `SESSION_SECRET` y `NODE_ENV=production`.
4. **Desplegar:**
   - Haz clic en **Deploy**. Vercel compilará el backend, generará el bundle estático y publicará la función en `/api`.

---

### 2.3 Despliegue mediante Vercel CLI

Si cuentas con Vercel CLI instalado en tu equipo (`npm i -g vercel`):

```bash
# 1. Autenticarse
vercel login

# 2. Vincular y configurar el proyecto
vercel

# 3. Cargar las variables de entorno
vercel env add DATABASE_URL production
vercel env add SESSION_SECRET production
vercel env add NODE_ENV production

# 4. Desplegar a producción
vercel --prod
```

---

## 3. Inicialización de la Base de Datos

Antes de operar en producción o localmente, inicializa el esquema en PostgreSQL:

1. **Ejecutar migraciones (Crea tablas e índices):**
   ```bash
   npm run db:migrate
   ```
2. **Verificar / Crear la Cuenta Administrador:**
   El sistema cuenta con la siguiente cuenta administrativa predeterminada:
   - **Correo:** `adm.candelo@demo.com`
   - **Contraseña:** `Panama2025++`
   - **Rol:** `ADMIN`
   
   *(Para restablecer o generar un usuario administrador inicial alternativo, puedes configurar temporalmente `BOOTSTRAP_ADMIN_EMAIL` y `BOOTSTRAP_ADMIN_PASSWORD` en `.env` y ejecutar `npm run db:bootstrap-admin`)*.

3. **(Opcional) Cargar datos de prueba:**
   ```bash
   npm run db:seed
   ```

---

## 4. Ejecución en Entorno Local de Desarrollo

### 4.1 Con PostgreSQL Local (o Docker Compose)

1. **Iniciar PostgreSQL:**
   ```bash
   docker compose up -d db
   ```
2. **Configurar `.env` en la raíz:**
   ```env
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/facturacion_adrian?sslmode=disable
   SESSION_SECRET=un_secreto_seguro_de_al_menos_48_caracteres_aleatorios_123456
   FRONTEND_URL=http://localhost:5173
   PORT=4000
   NODE_ENV=development
   ```
3. **Instalar dependencias y migrar:**
   ```bash
   npm install
   npm run db:migrate
   ```
4. **Iniciar en modo desarrollo:**
   ```bash
   npm run dev
   ```
   - **Frontend:** <http://localhost:5173>
   - **Backend API:** <http://localhost:4000/api/v1>

---

## 5. Verificación y Pruebas Técnicas

Para validar la integridad de la solución antes y después de cada despliegue:

```bash
# Compilar frontend y backend
npm run build

# Ejecutar batería de pruebas unitarias del dominio
npm test
```

### Endpoints de Monitoreo Post-Despliegue

- **Health Check del Sistema:**
  `GET https://<tu-app>.vercel.app/api/v1/health`
  Respuesta esperada:
  ```json
  {
    "success": true,
    "status": "OK",
    "timestamp": "2026-11-27T10:30:00.000Z"
  }
  ```
- **Prueba de Autenticación:**
  `POST https://<tu-app>.vercel.app/api/v1/auth/login` con credenciales de usuario.

---

## 6. Solución de Problemas Frecuentes (Troubleshooting)

| Síntoma / Error | Causa Probable | Solución |
| :--- | :--- | :--- |
| `INVALID_ORIGIN (403)` | La cabecera `Origin` no coincide con los orígenes permitidos. | Asegúrate de que `FRONTEND_URL` coincida con la URL del dominio o utiliza la URL automática `*.vercel.app`. |
| `DATABASE_URL is required` | Variable de entorno faltante en Vercel. | Ve a **Settings > Environment Variables** en Vercel y añade `DATABASE_URL`. Re-despliega el proyecto. |
| `EROFS: read-only file system` | Intento de escribir archivos en el disco raíz en Vercel. | El código ya utiliza automáticamente `os.tmpdir()` (`/tmp`) en Vercel. Asegúrate de tener los cambios de `backend/src/routes/documents.routes.ts`. |
| `SELF_SIGNED_CERT_IN_CHAIN` | Conexión SSL estricta rechazada por la base de datos de Neon. | El pooler en `backend/src/db/pool.ts` ya tiene configurado `ssl: { rejectUnauthorized: false }`. |
| Sesión no persiste tras recargar | Cookie bloqueada por navegador por falta de HTTPS o SameSite. | En local usa `localhost` (no IP); en Vercel HTTPS está activo por defecto y la cookie viaja segura. |
