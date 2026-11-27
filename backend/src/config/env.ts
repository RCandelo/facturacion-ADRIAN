import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import fs from "node:fs";

try {
  const envPath = fileURLToPath(new URL("../../../.env", import.meta.url));
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  } else {
    dotenv.config();
  }
} catch {
  // En entornos productivos serverless (ej. Vercel), las variables vienen preconfiguradas
}
