import type { RequestHandler } from "express";
import { hasAnyRole, isAppRole, type AppRole } from "../domain/access.js";
import { pool } from "../db/pool.js";
import { sessionCookieName, sessionCookieOptions, verifySessionToken } from "./session.js";

export interface AuthenticatedUser {
  objectId: string;
  name: string;
  email: string;
  roles: AppRole[];
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
    }
  }
}

export const requireAuth: RequestHandler = async (request, response, next) => {
  const token: unknown = request.cookies?.[sessionCookieName];
  if (typeof token !== "string") {
    response.status(401).json({ success: false, message: "Inicia sesión para continuar.", errorCode: "UNAUTHENTICATED" });
    return;
  }

  let payload;
  try {
    payload = await verifySessionToken(token);
  } catch {
    response.clearCookie(sessionCookieName, sessionCookieOptions);
    response.status(401).json({ success: false, message: "La sesión no es válida o ha caducado.", errorCode: "INVALID_SESSION" });
    return;
  }

  if (typeof payload.sub !== "string" || typeof payload.sv !== "number") {
    response.clearCookie(sessionCookieName, sessionCookieOptions);
    response.status(401).json({ success: false, message: "La sesión no es válida o ha caducado.", errorCode: "INVALID_SESSION" });
    return;
  }

  const { rows } = await pool.query(
    "SELECT id, email, role, is_active, session_version FROM app_users WHERE id = $1",
    [payload.sub]
  );
  const user = rows[0];
  if (!user || !user.is_active || Number(user.session_version) !== payload.sv || !isAppRole(user.role)) {
    response.clearCookie(sessionCookieName, sessionCookieOptions);
    response.status(401).json({ success: false, message: "La sesión no es válida o ha caducado.", errorCode: "INVALID_SESSION" });
    return;
  }

  request.authUser = {
    objectId: user.id,
    name: user.email,
    email: user.email,
    roles: [user.role]
  };
  next();
};

export function requireRoles(...requiredRoles: AppRole[]): RequestHandler {
  return (request, response, next) => {
    if (!request.authUser) {
      response.status(401).json({ success: false, message: "Inicia sesión para continuar.", errorCode: "UNAUTHENTICATED" });
      return;
    }
    if (!hasAnyRole(request.authUser.roles, requiredRoles)) {
      response.status(403).json({ success: false, message: "No tienes permisos para realizar esta acción.", errorCode: "FORBIDDEN" });
      return;
    }
    next();
  };
}
