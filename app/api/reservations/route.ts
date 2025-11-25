import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { listingId, name, email, phone, checkIn, checkOut, guests, notes } = body;

    if (!listingId || !name || !email || !checkIn) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Validate listing exists and availability
    const listing = await prisma.rentHeavenUnit.findUnique({ where: { id: listingId } });
    if (!listing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

    if (typeof (listing as any).availabilityCount === 'number' && (listing as any).availabilityCount <= 0) {
      return NextResponse.json({ error: 'Listing has no availability' }, { status: 400 });
    }

    // Create reservation and decrement availability in a transaction to avoid race conditions
    const resv = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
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

    return NextResponse.json({ success: true, reservation: { id: resv.id } }, { status: 201 });
  } catch (err) {
    console.error("/api/reservations POST error:", err);
    return NextResponse.json({ error: "Failed to create reservation" }, { status: 500 });
  }
}
