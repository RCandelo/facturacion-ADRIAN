import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRoles } from "../auth/auth.middleware.js";
import { hashPassword } from "../auth/password.js";
import { pool } from "../db/pool.js";
import { appRoles } from "../domain/access.js";

export const usersRouter = Router();

const createUserSchema = z.object({
  email: z.string().trim().email().max(320).transform((email) => email.toLowerCase()),
  password: z.string().min(12).max(200),
  role: z.enum(appRoles)
});

const updateUserSchema = z.object({
  password: z.string().min(12).max(200).optional(),
  role: z.enum(appRoles).optional(),
  isActive: z.boolean().optional()
}).refine((value) => Object.keys(value).length > 0);

usersRouter.use(requireAuth, requireRoles("ADMIN"));

usersRouter.get("/", async (_request, response) => {
  const { rows } = await pool.query(
    `SELECT id, email, role, is_active AS "isActive", created_at AS "createdAt"
     FROM app_users ORDER BY email`
  );
  response.json({ success: true, data: rows });
});

usersRouter.post("/", async (request, response) => {
  const parsed = createUserSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ success: false, message: "Revisa correo, contraseña y rol del usuario.", errorCode: "VALIDATION_ERROR", details: parsed.error.issues });
    return;
  }
  const passwordHash = await hashPassword(parsed.data.password);
  try {
    const { rows } = await pool.query(
      `INSERT INTO app_users (email, password_hash, role)
       VALUES ($1, $2, $3)
       RETURNING id, email, role, is_active AS "isActive", created_at AS "createdAt"`,
      [parsed.data.email, passwordHash, parsed.data.role]
    );
    response.status(201).json({ success: true, data: rows[0], message: "Usuario creado." });
  } catch (error) {
    if (isUniqueViolation(error)) {
      response.status(409).json({ success: false, message: "Ya existe una cuenta con ese correo.", errorCode: "EMAIL_ALREADY_EXISTS" });
      return;
    }
    throw error;
  }
});

usersRouter.patch("/:id", async (request, response) => {
  const parsed = updateUserSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ success: false, message: "Los cambios de usuario no son válidos.", errorCode: "VALIDATION_ERROR", details: parsed.error.issues });
    return;
  }
  const passwordHash = parsed.data.password
    ? await hashPassword(parsed.data.password)
    : null;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(7348261)");
    const { rows: currentRows } = await client.query(
      "SELECT id, role, is_active FROM app_users WHERE id = $1 FOR UPDATE",
      [request.params.id]
    );
    const current = currentRows[0];
    if (!current) {
      await client.query("ROLLBACK");
      response.status(404).json({ success: false, message: "No se encontró el usuario.", errorCode: "USER_NOT_FOUND" });
      return;
    }
    if (
      request.authUser?.objectId === current.id
      && ((parsed.data.role !== undefined && parsed.data.role !== "ADMIN") || parsed.data.isActive === false)
    ) {
      await client.query("ROLLBACK");
      response.status(409).json({ success: false, message: "No puedes quitarte el rol Admin ni desactivar tu propia cuenta.", errorCode: "SELF_ADMIN_CHANGE_FORBIDDEN" });
      return;
    }

    const removesActiveAdmin = current.role === "ADMIN"
      && current.is_active
      && ((parsed.data.role !== undefined && parsed.data.role !== "ADMIN") || parsed.data.isActive === false);
    if (removesActiveAdmin) {
      const { rows: adminRows } = await client.query(
        "SELECT COUNT(*)::int AS count FROM app_users WHERE role = 'ADMIN' AND is_active = TRUE"
      );
      if (adminRows[0].count <= 1) {
        await client.query("ROLLBACK");
        response.status(409).json({ success: false, message: "Debe permanecer al menos un usuario Admin activo.", errorCode: "LAST_ACTIVE_ADMIN" });
        return;
      }
    }

    const { rows } = await client.query(
      `UPDATE app_users
       SET role = COALESCE($2, role),
           is_active = COALESCE($3, is_active),
           password_hash = COALESCE($4, password_hash),
           session_version = session_version + CASE WHEN $4::text IS NULL THEN 0 ELSE 1 END,
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, email, role, is_active AS "isActive", created_at AS "createdAt"`,
      [current.id, parsed.data.role ?? null, parsed.data.isActive ?? null, passwordHash]
    );
    await client.query("COMMIT");
    response.json({ success: true, data: rows[0], message: "Usuario actualizado." });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

function isUniqueViolation(error: unknown): error is { code: string } {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}
