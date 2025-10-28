// lib/auth-server.ts
import { verifyToken } from "./auth";
import { cookies } from "next/headers";

export async function getCurrentUserFromCookie() {
  const cookieStore = await cookies();
  const token = cookieStore.get("rh_token")?.value;
  if (!token) return null;
  const payload = verifyToken(token as string) as any;
  if (!payload) return null;
  return { id: payload.userId };
}
