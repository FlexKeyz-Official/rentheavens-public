import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";
import bcrypt from "bcrypt";

export async function POST(req: Request) {
  try {
    const headerAuth = req.headers.get("authorization") || "";
    const bearerToken = headerAuth.startsWith("Bearer ") ? headerAuth.replace(/^Bearer\s+/i, "") : undefined;

    const cookie = req.headers.get("cookie") || "";
    const cookieToken = cookie
      .split("; ")
      .find((row) => row.startsWith("rh_token="))
      ?.split("=")[1];

    const token = bearerToken || cookieToken;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    const userId = decoded?.id || decoded?.userId;
    if (!userId) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const body = await req.json();
    const { currentPassword, newPassword } = body || {};
    if (!currentPassword || !newPassword) return NextResponse.json({ error: "Missing password fields" }, { status: 400 });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const match = await bcrypt.compare(String(currentPassword), user.password);
    if (!match) return NextResponse.json({ error: "Current password incorrect" }, { status: 401 });

    const hashed = await bcrypt.hash(String(newPassword), 10);
    await prisma.user.update({ where: { id: userId }, data: { password: hashed } });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("/api/me/password POST error:", err);
    return NextResponse.json({ error: "Failed to change password" }, { status: 500 });
  }
}
