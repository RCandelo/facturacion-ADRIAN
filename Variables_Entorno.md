# Catálogo de Variables de Entorno · SGTF

Este documento detalla todas las variables de entorno requeridas y opcionales para la ejecución local y en producción (Vercel / Cloud).

---

## Variables del Backend / API

| Variable | Tipo | Requerida | Valor por Defecto | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `DATABASE_URL` | String | **Sí** | *(Ninguno)* | Cadena de conexión PostgreSQL (soporta Neon con SSL y pooler). Formato: `postgresql://user:pass@host/db?sslmode=require` |
| `SESSION_SECRET` | String | **Sí** | *(Ninguno)* | Clave criptográfica para firma de tokens JWT de sesión. Mínimo 32 bytes (recomendado 48 bytes en base64url). |
| `NODE_ENV` | String | No | `development` | Entorno de ejecución (`development`, `production`, `test`). En producción activa cookies `Secure: true`. |
| `PORT` | Number | No | `4000` | Puerto HTTP para ejecución local del servidor Express (en Vercel no aplica, gestionado por runtime). |
| `FRONTEND_URL` | String | No | `http://localhost:5173` | Origen frontend permitido para CORS y validación CSRF. En Vercel se admiten automáticamente subdominios `*.vercel.app` y el mismo host. |
| `BOOTSTRAP_ADMIN_EMAIL` | String | Temporal | *(Ninguno)* | Correo para inicializar el primer usuario ADMIN mediante `npm run db:bootstrap-admin`. |
| `BOOTSTRAP_ADMIN_PASSWORD` | String | Temporal | *(Ninguno)* | Contraseña (mínimo 12 caracteres) para el primer usuario ADMIN. |

---

## Variables del Frontend (React + Vite)

| Variable | Tipo | Requerida | Valor por Defecto | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `VITE_API_URL` | String | No | `/api/v1` | Prefijo de base URL para las llamadas a la API. Al desplegar en Vercel unificado se deja por defecto `/api/v1`. |
| `API_PROXY_TARGET` | String | No | `http://localhost:4000` | Destino del proxy inverso de Vite en desarrollo local. |

---

## Ejemplo de Configuración Local (`.env`)

```env
DATABASE_URL=postgresql://neondb_owner:npg_1a8YwVqgWkEZ@ep-snowy-tree-bbt7jp9u-pooler.c-15.us-east-1.aws.neon.tech/neondb?sslmode=require
SESSION_SECRET=2_e2v0f7jO9uA3bK1m8zX5vL4wY7qR0tN3pS6uW9aD2fG5hJ8kL1mN4pQ7rT0vW3
FRONTEND_URL=http://localhost:5173
PORT=4000
NODE_ENV=development
```
