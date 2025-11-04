import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, role: true, createdAt: true },
    });
    return NextResponse.json({ users });
  } catch (err) {
    console.error("❌ GET /api/admin/users error:", err);
    return NextResponse.json({ users: [] }, { status: 500 });
  }
}
