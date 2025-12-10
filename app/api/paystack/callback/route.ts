import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { processAmbassadorCommission } from "@/lib/ambassador";

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET || '';
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const reference = url.searchParams.get('reference');
    if (!reference) return NextResponse.redirect(`${BASE_URL}/`);

    // verify payment server-side and then redirect user to reservation receipt
    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` },
    });
    const data = await res.json();
    if (!res.ok || !data?.data) {
      console.warn('/api/paystack/callback: verify returned no data', data);
      return NextResponse.redirect(`${BASE_URL}/`);
    }

    if (data.data.status === 'success') {
      const reservationId = data.data.metadata?.reservationId as string | undefined;
      const paymentAmount = data.data.amount / 100; // Paystack returns amount in kobo
      let paidReservationId: string | null = null;

      // update payment and reservation (guard in case Payment model missing)
      try {
        if ((prisma as any).payment && typeof (prisma as any).payment.findUnique === 'function') {
          const payment = await (prisma as any).payment.findUnique({ where: { reference } });
          if (payment) {
            try { await (prisma as any).payment.update({ where: { id: payment.id }, data: { status: 'PAID' } }); } catch (e) { console.warn('Failed to update payment status:', (e as any)?.message || e); }
            try { 
              await prisma.reservation.update({ where: { id: payment.reservationId }, data: { paid: true } }); 
              paidReservationId = payment.reservationId;
            } catch (e) { console.warn('Failed to mark reservation paid by payment.reservationId:', (e as any)?.message || e); }
          } else if (reservationId) {
            try { 
              await prisma.reservation.update({ where: { id: reservationId }, data: { paid: true } }); 
              paidReservationId = reservationId;
            } catch (e) { console.warn('Failed to mark reservation paid by metadata reservationId:', (e as any)?.message || e); }
          }
        } else if (reservationId) {
          try { 
            await prisma.reservation.update({ where: { id: reservationId }, data: { paid: true } }); 
            paidReservationId = reservationId;
          } catch (e) { console.warn('Failed to mark reservation paid (no Payment model):', (e as any)?.message || e); }
        }
      } catch (e) {
        console.warn('/api/paystack/callback: error updating DB after verify:', (e as any)?.message || e);
      }

      // Process ambassador commission if reservation was paid
      if (paidReservationId && paymentAmount > 0) {
        try {
          await processAmbassadorCommission(paidReservationId, paymentAmount);
        } catch (e) {
          console.warn('Failed to process ambassador commission:', (e as any)?.message || e);
        }
      }

      // redirect to reservation receipt on configured base URL
      if (reservationId) {
        return NextResponse.redirect(`${BASE_URL}/reservations/${reservationId}`);
      }
    }

    return NextResponse.redirect(`${BASE_URL}/`);
  } catch (err) {
    console.error('/api/paystack/callback error:', (err as any)?.message || err);
    return NextResponse.redirect(`${BASE_URL}/`);
  }
}
