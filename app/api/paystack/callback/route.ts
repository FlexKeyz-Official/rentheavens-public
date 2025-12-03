import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET || '';

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const reference = url.searchParams.get('reference');
    if (!reference) return NextResponse.redirect(new URL('/', url).toString());

    // verify payment server-side and then redirect user to reservation receipt
    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` },
    });
    const data = await res.json();
    if (!res.ok || !data?.data) {
      return NextResponse.redirect(new URL('/', url).toString());
    }

    if (data.data.status === 'success') {
      const reservationId = data.data.metadata?.reservationId;
      // update payment and reservation
      const payment = await prisma.payment.findUnique({ where: { reference } });
      if (payment) {
        await prisma.payment.update({ where: { id: payment.id }, data: { status: 'PAID' } });
        await prisma.reservation.update({ where: { id: payment.reservationId }, data: { paid: true } });
      } else if (reservationId) {
        await prisma.reservation.update({ where: { id: reservationId }, data: { paid: true } });
      }

      // redirect to reservation receipt
      if (reservationId) {
        return NextResponse.redirect(new URL(`/reservations/${reservationId}`, url).toString());
      }
    }

    return NextResponse.redirect(new URL('/', url).toString());
  } catch (err) {
    console.error('/api/paystack/callback error:', err);
    return NextResponse.redirect(new URL('/', req.url).toString());
  }
}
