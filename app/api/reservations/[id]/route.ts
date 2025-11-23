import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = (params as any)?.then ? await (params as any) : params;
    const { id } = resolvedParams as { id: string };

    const resv = await prisma.reservation.findUnique({ where: { id } });
    if (!resv) return NextResponse.json({ error: "Reservation not found" }, { status: 404 });

    return NextResponse.json({ reservation: resv });
  } catch (err) {
    console.error("/api/reservations/[id] GET error:", err);
    return NextResponse.json({ error: "Failed to fetch reservation" }, { status: 500 });
  }
}
