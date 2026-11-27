import "./config/env.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { authRouter } from "./routes/auth.routes.js";
import { dashboardRouter } from "./routes/dashboard.routes.js";
import { documentsRouter } from "./routes/documents.routes.js";
import { invoicesRouter } from "./routes/invoices.routes.js";
import { usersRouter } from "./routes/users.routes.js";

export const app = express();

const configuredFrontendOrigin = process.env.FRONTEND_URL
  ? new URL(process.env.FRONTEND_URL).origin
  : undefined;

function isOriginAllowed(origin: string | undefined, hostHeader: string | undefined): boolean {
  if (!origin) return true;
  if (configuredFrontendOrigin && origin === configuredFrontendOrigin) return true;
  if (hostHeader) {
    try {
      if (new URL(origin).host === hostHeader) return true;
    } catch {
      // Ignorar URL malformada
    }
  }
  try {
    const originHostname = new URL(origin).hostname;
    if (originHostname.endsWith(".vercel.app")) return true;
    if (originHostname === "localhost" || originHostname === "127.0.0.1") return true;
  } catch {
    // Ignorar URL malformada
  }
  return false;
}

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || isOriginAllowed(origin, undefined)) {
      callback(null, true);
    } else {
      callback(new Error("No permitido por CORS"));
    }
  },
  credentials: true
}));

app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));

app.use((request, response, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
    const origin = request.get("origin");
    const host = request.get("host");
    if (origin && !isOriginAllowed(origin, host)) {
      response.status(403).json({
        success: false,
        message: "La solicitud no tiene un origen permitido.",
        errorCode: "INVALID_ORIGIN"
      });
      return;
    }
  }
  next();
});

// Health check para Vercel y monitoreo
app.get("/api/v1/health", (_req, res) => {
  res.json({ success: true, status: "OK", timestamp: new Date().toISOString() });
});
app.get("/api", (_req, res) => {
  res.json({ success: true, message: "SGTF API operativa" });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1", dashboardRouter);
app.use("/api/v1", documentsRouter);
app.use("/api/v1/invoices", invoicesRouter);
app.use("/api/v1/users", usersRouter);

app.use("/api/v1", (_request, response) => {
  response.status(404).json({
    success: false,
    message: "El endpoint solicitado no existe.",
    errorCode: "API_ROUTE_NOT_FOUND"
  });
});

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled API error", error);
  response.status(500).json({
    success: false,
    message: "Error interno del servidor.",
    errorCode: "INTERNAL_ERROR"
  });
});
