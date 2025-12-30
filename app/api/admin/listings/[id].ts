import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const body = await req.json().catch(() => ({}));

    const updates: Record<string, any> = {};

    if (body.status !== undefined) {
      const status = String(body.status);
      if (!["APPROVED", "REJECTED"].includes(status)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }
      updates.status = status;
    }

    if (body.isPopular !== undefined) {
      updates.isPopular = Boolean(body.isPopular);
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    }

    const updated = await prisma.rentHeavenUnit.update({
      where: { id: params.id },
      data: updates,
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error("PATCH /api/admin/listings/[id] error:", err);
    return NextResponse.json({ error: (err as Error)?.message || "Internal error" }, { status: 500 });
  }
}
