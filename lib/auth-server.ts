// lib/auth-server.ts
import { verifyToken } from "./auth";
import { cookies } from "next/headers";
import prisma from "./prisma";

export async function getCurrentUserFromCookie() {
  const cookieStore = await cookies();
  const token = cookieStore.get("rh_token")?.value;
  if (!token) return null;

  const payload = verifyToken(token as string) as any;
  const userId = payload?.userId || payload?.id;
  if (!userId) return null;

  // Optionally fetch full user record (include role for client-side decisions)
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, createdAt: true, role: true },
  });

  return user;
}
