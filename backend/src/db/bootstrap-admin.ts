import { z } from "zod";
import { hashPassword } from "../auth/password.js";
import { pool } from "./pool.js";

const bootstrapSchema = z.object({
  email: z.string().trim().email().max(320).transform((email) => email.toLowerCase()),
  password: z.string().min(12).max(200)
});

try {
  const parsed = bootstrapSchema.safeParse({
    email: process.env.BOOTSTRAP_ADMIN_EMAIL,
    password: process.env.BOOTSTRAP_ADMIN_PASSWORD
  });
  if (!parsed.success) {
    throw new Error("Set a valid BOOTSTRAP_ADMIN_EMAIL and a BOOTSTRAP_ADMIN_PASSWORD of at least 12 characters.");
  }

  const { rows: admins } = await pool.query(
    "SELECT id FROM app_users WHERE role = 'ADMIN' LIMIT 1"
  );
  if (admins.length > 0) {
    throw new Error("An ADMIN account already exists; bootstrap is only for the first administrator.");
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const { rows } = await pool.query(
    `INSERT INTO app_users (email, password_hash, role)
     VALUES ($1, $2, 'ADMIN')
     ON CONFLICT (email) DO NOTHING
     RETURNING id`,
    [parsed.data.email, passwordHash]
  );
  if (rows.length === 0) {
    throw new Error("A user with that email already exists; bootstrap did not create an administrator.");
  }
  console.log("Initial ADMIN account created. Remove the bootstrap credentials from .env.");
} catch (error) {
  console.error("Admin bootstrap failed.", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
