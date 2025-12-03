import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = (params as any)?.then ? await (params as any) : params;
    const { id } = resolvedParams as { id: string };

    // Fetch reservation without referencing payments relation directly
    const resv = await prisma.reservation.findUnique({ where: { id }, include: { listing: true, user: true } });

    if (!resv) {
      console.warn(`/api/reservations/[id] GET: reservation not found (id=${id})`);
      return NextResponse.json({ error: "Reservation not found" }, { status: 404 });
    }

    // Payments relation may not exist if Prisma migrations haven't been applied.
    // Try fetching payments separately and tolerate failures.
    let payments: any[] = [];
    try {
      if ((prisma as any).payment && typeof (prisma as any).payment.findMany === 'function') {
        payments = await (prisma as any).payment.findMany({ where: { reservationId: id } });
      }
    } catch (e) {
      // Log but do not fail — the API should still return the reservation.
      console.warn(`/api/reservations/[id] GET: could not fetch payments (maybe missing model/migration):`, (e as any)?.message || e);
      payments = [];
    }

    const paid = !!resv.paid || payments.some((p) => p.status === 'PAID');

    // Return reservation and any available payment info (front-end will show Pay CTA when unpaid)
    return NextResponse.json({ reservation: resv, paid, payments });
  } catch (err) {
    console.error("/api/reservations/[id] GET error:", (err as any)?.message || err, (err as any)?.stack || 'no-stack');
    const msg = process.env.NODE_ENV !== 'production' ? String((err as any)?.message || err) : 'Failed to fetch reservation';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
