import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { processAmbassadorCommission } from "@/lib/ambassador";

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
      const paymentAmount = data.data.amount / 100; // Paystack returns amount in kobo
      let paidReservationId: string | null = null;

      // find payment by reference (guard if Payment model missing)
      try {
        if ((prisma as any).payment && typeof (prisma as any).payment.findUnique === 'function') {
          const payment = await (prisma as any).payment.findUnique({ where: { reference } });
          if (!payment) {
            const reservationId = data.data.metadata?.reservationId;
            if (reservationId) {
              try { 
                await prisma.reservation.update({ where: { id: reservationId }, data: { paid: true } }); 
                paidReservationId = reservationId;
              } catch (e) { console.warn('Failed to mark reservation paid by metadata:', (e as any)?.message || e); }
            }
          } else {
            try { await (prisma as any).payment.update({ where: { id: payment.id }, data: { status: 'PAID' } }); } catch (e) { console.warn('Failed to update payment status:', (e as any)?.message || e); }
            try { 
              await prisma.reservation.update({ where: { id: payment.reservationId }, data: { paid: true } }); 
              paidReservationId = payment.reservationId;
            } catch (e) { console.warn('Failed to mark reservation paid by payment.reservationId:', (e as any)?.message || e); }
          }
        } else {
          // Payment model missing — fallback to metadata
          const reservationId = data.data.metadata?.reservationId;
          if (reservationId) {
            try { 
              await prisma.reservation.update({ where: { id: reservationId }, data: { paid: true } }); 
              paidReservationId = reservationId;
            } catch (e) { console.warn('Failed to mark reservation paid (no Payment model):', (e as any)?.message || e); }
          }
        }
      } catch (e) {
        console.warn('/api/paystack/verify: DB update error:', (e as any)?.message || e);
      }

      // Process ambassador commission if reservation was paid
      if (paidReservationId && paymentAmount > 0) {
        try {
          await processAmbassadorCommission(paidReservationId, paymentAmount);
        } catch (e) {
          console.warn('Failed to process ambassador commission:', (e as any)?.message || e);
        }
      }

      return NextResponse.json({ success: true, data: data.data });
    }

    return NextResponse.json({ error: 'Payment not successful', raw: data }, { status: 400 });
  } catch (err) {
    console.error('/api/paystack/verify error:', (err as any)?.message || err);
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
  }
}
