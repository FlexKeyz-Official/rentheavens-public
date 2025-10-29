// lib/auth-server.ts
import { verifyToken } from "./auth";
import { cookies } from "next/headers";
import prisma from "./prisma";

export async function getCurrentUserFromCookie() {
  const cookieStore = await cookies();
  const token = cookieStore.get("rh_token")?.value;
  if (!token) return null;

  const payload = verifyToken(token as string) as any;
  if (!payload?.userId) return null;

  // Optionally fetch full user record
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, email: true, createdAt: true },
  });

  return user;
}
