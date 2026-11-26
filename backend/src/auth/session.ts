import "../config/env.js";
import { SignJWT, jwtVerify } from "jose";
import type { CookieOptions } from "express";

const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret || Buffer.byteLength(sessionSecret) < 32) {
  throw new Error("SESSION_SECRET must contain at least 32 bytes");
}

const sessionKey = new TextEncoder().encode(sessionSecret);
const sessionIssuer = "sgtf-api";
const sessionAudience = "sgtf-web";

export const sessionCookieName = "sgtf_session";
export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/api/v1"
} satisfies CookieOptions;

export const sessionCookieMaxAge = 8 * 60 * 60 * 1000;

export function createSessionToken(userId: string, sessionVersion: number) {
  return new SignJWT({ sv: sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuer(sessionIssuer)
    .setAudience(sessionAudience)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(sessionKey);
}

export async function verifySessionToken(token: string) {
  const { payload } = await jwtVerify(token, sessionKey, {
    issuer: sessionIssuer,
    audience: sessionAudience
  });
  return payload;
}
