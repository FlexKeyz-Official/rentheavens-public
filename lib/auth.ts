// lib/auth.ts
import { serialize } from "cookie";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET!;
const JWT_EXPIRES_IN = Number(process.env.JWT_EXPIRES_IN || 60 * 60 * 24 * 7); // seconds (default 7 days)

if (!JWT_SECRET) {
  throw new Error("Missing JWT_SECRET in environment");
}

export function signToken(payload: Record<string, any>) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err: any) {
    try {
      const preview = typeof token === 'string' ? token.substring(0, 40) + '...' : String(token);
      console.warn('[auth] verifyToken failed for token:', preview, 'error:', err.message);
    } catch (e) {
      console.warn('[auth] verifyToken failed and could not preview token');
    }
    return null;
  }
}

export function createSerializedAuthCookie(token: string) {
  const isDev = process.env.NODE_ENV === 'development';
  
  return serialize("rh_token", token, {
    httpOnly: true,
    secure: !isDev, // Only use HTTPS in production
    sameSite: "lax",
    path: "/",
    maxAge: JWT_EXPIRES_IN,
    domain: isDev ? 'localhost' : undefined, // Explicitly set for localhost
  });
}
