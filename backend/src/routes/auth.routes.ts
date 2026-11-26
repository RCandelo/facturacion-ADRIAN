import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { requireAuth } from "../auth/auth.middleware.js";
import { authenticateLocalPassword } from "../auth/providers/local-password.js";
import {
  createSessionToken,
  sessionCookieMaxAge,
  sessionCookieName,
  sessionCookieOptions
} from "../auth/session.js";

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().trim().email().max(320).transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(200)
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Demasiados intentos. Espera unos minutos y vuelve a intentar.", errorCode: "LOGIN_RATE_LIMITED" }
});

authRouter.post("/login", loginLimiter, async (request, response) => {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ success: false, message: "Ingresa un correo y una contraseña válidos.", errorCode: "VALIDATION_ERROR" });
    return;
  }

  const user = await authenticateLocalPassword(parsed.data.email, parsed.data.password);
  if (!user) {
    response.status(401).json({ success: false, message: "Correo o contraseña incorrectos.", errorCode: "INVALID_CREDENTIALS" });
    return;
  }

  const token = await createSessionToken(user.id, Number(user.session_version));
  response.cookie(sessionCookieName, token, {
    ...sessionCookieOptions,
    maxAge: sessionCookieMaxAge
  });
  response.json({
    success: true,
    data: {
      objectId: user.id,
      name: user.email,
      email: user.email,
      roles: [user.role]
    }
  });
});

authRouter.post("/logout", (_request, response) => {
  response.clearCookie(sessionCookieName, sessionCookieOptions);
  response.json({ success: true, data: null, message: "Sesión cerrada." });
});

authRouter.get("/me", requireAuth, (request, response) => {
  if (!request.authUser) {
    response.status(401).json({ success: false, message: "Inicia sesión para continuar.", errorCode: "UNAUTHENTICATED" });
    return;
  }
  response.json({ success: true, data: request.authUser });
});
