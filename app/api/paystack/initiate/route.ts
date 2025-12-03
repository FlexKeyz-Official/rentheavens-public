import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET || '';
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;

export async function POST(req: Request) {
  try {
    const { reservationId } = await req.json();
    if (!reservationId) return NextResponse.json({ error: 'reservationId required' }, { status: 400 });

    // Fetch reservation without assuming payments relation exists on the client
    const reservation = await prisma.reservation.findUnique({ where: { id: reservationId }, include: { listing: true, user: true } });
    if (!reservation) return NextResponse.json({ error: 'Reservation not found' }, { status: 404 });

    // Try to load payments separately; tolerate failures if Payment model/migration is missing
    let payment: any = null;
    let payments: any[] = [];
    try {
      if ((prisma as any).payment && typeof (prisma as any).payment.findMany === 'function') {
        payments = await (prisma as any).payment.findMany({ where: { reservationId } });
        payment = payments.find((p: any) => p.status === 'PENDING') || null;
      }
    } catch (e) {
      console.warn('Could not fetch payments during initiate (maybe missing model/migration):', (e as any)?.message || e);
      payments = [];
      payment = null;
    }

    // compute amount if no existing payment
    let amount = payment ? Number(payment.amount) : null;
    if (amount === null) {
      const listing = reservation.listing as any;
      const price = Number(listing?.price || 0);
      const unitDays: Record<string, number> = { NIGHT: 1, DAY: 1, WEEK: 7, MONTH: 30, YEAR: 365 };
      const days = (reservation.durationQty || 0) * (unitDays[(reservation.durationUnit as any) || 'DAY'] || 0);
      let pricePerDay = price;
      const pricePeriod = (listing as any)?.pricePeriod as string;
      switch (pricePeriod) {
        case 'WEEKLY':
          pricePerDay = price / 7; break;
        case 'PER_MONTH':
          pricePerDay = price / 30; break;
        case 'ANNUALLY':
          pricePerDay = price / 365; break;
        default:
          pricePerDay = price; break;
      }
      amount = Math.max(0, pricePerDay * days);
    }

    // create payment record if missing and if payment model exists
    if (!payment) {
      try {
        if ((prisma as any).payment && typeof (prisma as any).payment.create === 'function') {
          payment = await (prisma as any).payment.create({ data: { reservationId: reservation.id, amount, currency: 'NGN', status: 'PENDING' } });
        }
      } catch (e) {
        console.warn('Could not create payment record during initiate:', (e as any)?.message || e);
        payment = null;
      }
    }

    if (!PAYSTACK_SECRET) {
      return NextResponse.json({ message: 'Paystack not configured', reservation, payment });
    }

    // Prefer the request origin (for local testing) when building callback URL
    const headers = (req as any).headers;
    // Node Fetch Request in Next may not expose a Headers map directly; try get via req.headers.get if available
    let origin: string | null = null;
    try {
      if (typeof (req as any).headers?.get === 'function') {
        origin = (req as any).headers.get('origin') || (req as any).headers.get('referer') || null;
      } else if (headers && typeof headers === 'object') {
        origin = headers['origin'] || headers['referer'] || headers['Referer'] || null;
      }
    } catch (e) {
      origin = null;
    }

    const callbackBase = origin || BASE_URL;

    // initialize Paystack transaction
    const callbackUrl = `${callbackBase.replace(/\/$/, '')}/api/paystack/callback`;
    console.info('/api/paystack/initiate: initiating Paystack transaction with callback_url=', callbackUrl);
    const initRes = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: reservation.email, amount: Math.round(Number(amount) * 100), callback_url: callbackUrl, metadata: { reservationId: reservation.id, paymentId: payment?.id } }),
    });
    const initData = await initRes.json();
    if (!initRes.ok || !initData?.data) return NextResponse.json({ error: 'Paystack init failed', raw: initData }, { status: 500 });

    // update payment reference if possible
    if (payment && initData.data.reference) {
      try { await prisma.payment.update({ where: { id: payment.id }, data: { reference: initData.data.reference } }); } catch (e) { console.warn('Failed to update payment reference:', e); }
    }

    return NextResponse.json({ authorization_url: initData.data.authorization_url, reference: initData.data.reference });
  } catch (err) {
    console.error('/api/paystack/initiate error:', err);
    return NextResponse.json({ error: 'Failed to initiate payment' }, { status: 500 });
  }
}
