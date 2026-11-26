import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig(({ mode }) => {
  const projectRoot = fileURLToPath(new URL("..", import.meta.url));
  const env = loadEnv(mode, projectRoot, "");
  return {
    envDir: projectRoot,
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        "/api": env.API_PROXY_TARGET || "http://localhost:4000"
      }
    }
  };
});
