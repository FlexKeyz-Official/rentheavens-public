import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET || "";

export async function POST(req: Request) {
  try {
    const { reference } = await req.json();
    if (!reference) return NextResponse.json({ error: "Reference required" }, { status: 400 });

    // Verify with Paystack
    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` },
    });

    const data = await res.json();
    if (!res.ok || !data?.data) return NextResponse.json({ error: "Verification failed" }, { status: 400 });

    if (data.data.status === 'success') {
      // find payment by reference
      const payment = await prisma.payment.findUnique({ where: { reference } });
      if (!payment) {
        // maybe metadata contained reservationId, try update by metadata
        const reservationId = data.data.metadata?.reservationId;
        if (reservationId) {
          await prisma.reservation.update({ where: { id: reservationId }, data: { paid: true } });
        }
      } else {
        await prisma.payment.update({ where: { id: payment.id }, data: { status: 'PAID' } });
        await prisma.reservation.update({ where: { id: payment.reservationId }, data: { paid: true } });
      }

      return NextResponse.json({ success: true, data: data.data });
    }

    return NextResponse.json({ error: 'Payment not successful', raw: data }, { status: 400 });
  } catch (err) {
    console.error('/api/paystack/verify error:', err);
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
  }
}
