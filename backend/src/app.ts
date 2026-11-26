import "./config/env.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { authRouter } from "./routes/auth.routes.js";
import { dashboardRouter } from "./routes/dashboard.routes.js";
import { invoicesRouter } from "./routes/invoices.routes.js";
import { usersRouter } from "./routes/users.routes.js";

export const app = express();
const frontendOrigin = new URL(process.env.FRONTEND_URL ?? "http://localhost:5173").origin;

app.use(cors({ origin: frontendOrigin, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use((request, response, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method) && request.get("origin") !== frontendOrigin) {
    response.status(403).json({ success: false, message: "La solicitud no tiene un origen permitido.", errorCode: "INVALID_ORIGIN" });
    return;
  }
  next();
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1", dashboardRouter);
app.use("/api/v1/invoices", invoicesRouter);
app.use("/api/v1/users", usersRouter);
app.use("/api/v1", (_request, response) => {
  response.status(404).json({ success: false, message: "El endpoint solicitado no existe.", errorCode: "API_ROUTE_NOT_FOUND" });
});
app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled API error", error);
  response.status(500).json({ success: false, message: "Error interno del servidor.", errorCode: "INTERNAL_ERROR" });
});
