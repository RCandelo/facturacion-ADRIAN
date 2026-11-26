import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { pool } from "./pool.js";

try {
  const migrationPath = fileURLToPath(new URL("./schema.sql", import.meta.url));
  const migration = await readFile(migrationPath, "utf8");
  await pool.query(migration);
  console.log("Database schema is up to date.");
} catch (error) {
  console.error("Database migration failed.", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
