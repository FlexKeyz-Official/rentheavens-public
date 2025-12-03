import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import type { Prisma } from "@prisma/client";

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET || '';
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;

// utility: convert reservation duration to days
const unitDays: Record<string, number> = {
  NIGHT: 1,
  DAY: 1,
  WEEK: 7,
  MONTH: 30,
  YEAR: 365,
};

const pricePeriodToMinUnitOrder: Record<string, number> = {
  PER_NIGHT: 0,
  DAILY: 0,
  WEEKLY: 1,
  PER_MONTH: 2,
  ANNUALLY: 3,
};

const reservationUnitOrder: Record<string, number> = {
  NIGHT: 0,
  DAY: 0,
  WEEK: 1,
  MONTH: 2,
  YEAR: 3,
};

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { listingId, name, email, phone, checkIn, checkOut, guests, notes, durationQty, durationUnit } = body;

    if (!listingId || !name || !email || !checkIn) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Validate listing exists and availability
    const listing = await prisma.rentHeavenUnit.findUnique({ where: { id: listingId } });
    if (!listing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

    if (typeof (listing as any).availabilityCount === 'number' && (listing as any).availabilityCount <= 0) {
      return NextResponse.json({ error: 'Listing has no availability' }, { status: 400 });
    }

    // Validate duration unit vs listing price period: disallow booking in smaller-than-listing units
    const listingPricePeriod = (listing as any).pricePeriod as string;
    const minOrder = (pricePeriodToMinUnitOrder as any)[listingPricePeriod] ?? 0;
    const resvOrder = reservationUnitOrder[durationUnit as string] ?? 0;

    if (resvOrder < minOrder) {
      return NextResponse.json({ error: `Invalid duration unit for this listing. Use ${listingPricePeriod} or larger.` }, { status: 400 });
    }

    // compute total amount (in listing currency) based on days conversion
    const days = (durationQty ? Number(durationQty) : 0) * (unitDays[durationUnit as string] || 0);
    // compute listing price per day depending on listing.pricePeriod
    const price = Number((listing as any).price || 0);
    const pricePeriod = (listing as any).pricePeriod as string;
    let pricePerDay = price;
    switch (pricePeriod) {
      case 'WEEKLY':
        pricePerDay = price / 7;
        break;
      case 'PER_MONTH':
        pricePerDay = price / 30;
        break;
      case 'ANNUALLY':
        pricePerDay = price / 365;
        break;
      case 'PER_NIGHT':
      case 'DAILY':
        pricePerDay = price;
        break;
      default:
        pricePerDay = price;
    }

    const totalAmount = Math.max(0, pricePerDay * days);

    // Create reservation and decrement availability in a transaction to avoid race conditions
    // Try to resolve authenticated user from Authorization header or cookie
    let token: string | null = null;
    const authHeader = req.headers.get("authorization") || "";
    if (authHeader.startsWith("Bearer ")) token = authHeader.replace(/^Bearer\s+/, "");
    else {
      const cookieHeader = req.headers.get("cookie") || "";
      const match = cookieHeader.match(/rh_token=([^;\s]+)/);
      if (match) token = match[1];
    }

    const payload = token ? verifyToken(token as string) : null;
    const authUserId = (payload as any)?.userId || (payload as any)?.id || undefined;

    // Enforce authentication: require logged-in user to create reservations
    if (!authUserId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Create reservation inside a transaction; create payment record separately so migration issues
    const createdResv = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const created = await tx.reservation.create({
        data: {
          listingId,
          name,
          email,
          phone: phone || null,
          checkIn: new Date(checkIn),
          checkOut: checkOut ? new Date(checkOut) : null,
          guests: guests ? Number(guests) : null,
          notes: notes || null,
          durationQty: durationQty ? Number(durationQty) : null,
          durationUnit: durationUnit || null,
          userId: authUserId || undefined,
        },
      });

      // decrement availabilityCount if column exists
      try {
        const current = await tx.rentHeavenUnit.findUnique({ where: { id: listingId } });
        const currentCount = typeof (current as any).availabilityCount === 'number' ? (current as any).availabilityCount : undefined;
        if (typeof currentCount === 'number') {
          const newCount = Math.max(0, currentCount - 1);
          await tx.rentHeavenUnit.update({ where: { id: listingId }, data: { availabilityCount: newCount, availability: newCount > 0 } });
        }
      } catch (e) {
        console.warn('Failed to decrement availabilityCount in transaction:', e);
      }

      return created;
    });

    // Try to create a payment record; if payments table or migration is missing, continue without failing
    let createdPayment: any = null;
    try {
      // Only create a payment if amount > 0
      if (totalAmount > 0) {
        createdPayment = await prisma.payment.create({
          data: {
            reservationId: createdResv.id,
            amount: totalAmount,
            currency: 'NGN',
            status: 'PENDING',
          },
        });
      }
    } catch (e) {
      console.warn('Could not create payment record (migration missing or table not present):', e);
      createdPayment = null;
    }

    // After transaction, initialize Paystack transaction (if secret provided)
    const createdRes = createdResv;

    const responseBody: any = { success: true, reservation: { id: createdRes.id }, payment: null };

    if (PAYSTACK_SECRET) {
      try {
        const initRes = await fetch('https://api.paystack.co/transaction/initialize', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${PAYSTACK_SECRET}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
            amount: Math.round(totalAmount * 100), // paystack uses kobo
            callback_url: `${BASE_URL}/api/paystack/callback`,
            metadata: { reservationId: createdRes.id, paymentId: createdPayment.id },
          }),
        });

        const initData = await initRes.json();
        if (initRes.ok && initData?.data) {
          // update payment reference
          await prisma.payment.update({ where: { id: createdPayment.id }, data: { reference: initData.data.reference } });
          responseBody.payment = { authorization_url: initData.data.authorization_url, reference: initData.data.reference, amount: createdPayment.amount };
        }
      } catch (e) {
        console.warn('Paystack init failed:', e);
      }
    }

    return NextResponse.json(responseBody, { status: 201 });
  } catch (err) {
    console.error("/api/reservations POST error:", err);
    return NextResponse.json({ error: "Failed to create reservation" }, { status: 500 });
  }
}
