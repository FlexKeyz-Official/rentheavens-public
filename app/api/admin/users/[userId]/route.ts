import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function PATCH(req: Request, { params }: { params: Promise<{ userId: string }> }) {
  try {
    const { userId } = await params;
    const { role } = await req.json();

    if (!["USER", "LANDLORD", "ADMIN"].includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { role },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("❌ PATCH /api/admin/users/[userId] error:", err);
    return NextResponse.json({ error: "Failed to update role" }, { status: 500 });
  }
}
