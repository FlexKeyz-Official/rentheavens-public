import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt, { JwtPayload } from "jsonwebtoken";
import prisma from "@/lib/prisma";

const JWT_SECRET = process.env.JWT_SECRET!;

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("rh_token")?.value;
    if (!token) return NextResponse.json({ user: null }, { status: 401 });

    const decoded = jwt.verify(token, JWT_SECRET);
    if (typeof decoded !== "object" || !("userId" in decoded)) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    const userId = (decoded as JwtPayload).userId as string;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, createdAt: true },
    });

    return NextResponse.json({ user });
  } catch (err) {
    console.error("❌ /api/me error:", err);
    return NextResponse.json({ user: null }, { status: 401 });
  }
}
