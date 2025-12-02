import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import prisma from "@/lib/prisma";

const JWT_SECRET = process.env.JWT_SECRET || "please-set-a-secret";

export async function POST(req: Request) {
  try {
    const { token, password } = await req.json();
    if (!token || !password) return NextResponse.json({ error: "Token and password required" }, { status: 400 });

    let payload: any = null;
    try {
      payload = jwt.verify(token, JWT_SECRET) as any;
    } catch (e) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 400 });
    }

    const userId = payload?.id;
    if (!userId) return NextResponse.json({ error: "Invalid token payload" }, { status: 400 });

    const hashed = await bcrypt.hash(String(password), 10);

    await prisma.user.update({ where: { id: userId }, data: { password: hashed } });

    return NextResponse.json({ message: "Password updated" });
  } catch (err) {
    console.error("RESET ERROR:", err);
    return NextResponse.json({ error: "Failed to reset password" }, { status: 500 });
  }
}
