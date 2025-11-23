import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { listingId, name, email, phone, checkIn, checkOut, guests, notes } = body;

    if (!listingId || !name || !email || !checkIn) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Validate listing exists
    const listing = await prisma.rentHeavenUnit.findUnique({ where: { id: listingId } });
    if (!listing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

    const resv = await prisma.reservation.create({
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

    return NextResponse.json({ success: true, reservation: { id: resv.id } }, { status: 201 });
  } catch (err) {
    console.error("/api/reservations POST error:", err);
    return NextResponse.json({ error: "Failed to create reservation" }, { status: 500 });
  }
}
