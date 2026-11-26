import { pool } from "../../db/pool.js";
import { isAppRole } from "../../domain/access.js";
import { dummyPasswordHash, verifyPassword } from "../password.js";

export async function authenticateLocalPassword(email: string, password: string) {
  const { rows } = await pool.query(
    "SELECT id, email, password_hash, role, is_active, session_version FROM app_users WHERE email = $1",
    [email]
  );
  const user = rows[0];
  const passwordMatches = await verifyPassword(
    password,
    user?.password_hash ?? dummyPasswordHash
  );
  if (!user || !user.is_active || !passwordMatches || !isAppRole(user.role)) {
    return null;
  }
  return user;
}
