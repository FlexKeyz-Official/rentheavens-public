import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import type { Reservation } from "@prisma/client";

export const runtime = "nodejs";

function verifyAdmin(req: NextRequest) {
  const cookieToken = req.cookies.get("rh_token")?.value;
  const header = req.headers.get("authorization") || "";
  const bearerToken = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/i, "") : undefined;
  const token = cookieToken || bearerToken;
  if (!token) throw new Error("Unauthorized");
  const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { role?: string };
  if (decoded.role !== "ADMIN") throw new Error("Forbidden");
  return decoded;
}

export async function GET(req: NextRequest) {
  try {
    verifyAdmin(req);
    // Only include completed (paid) reservations for admin view
    const resvs = await prisma.reservation.findMany({
      where: {
        OR: [
          { paid: true },
          { payments: { some: { status: 'PAID' } } },
        ],
      },
      orderBy: { createdAt: "desc" },
      include: { listing: { include: { owner: true } } },
    });

    const out = resvs.map((r: Reservation & { listing?: any }) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      guests: r.guests,
      notes: r.notes,
      checkIn: r.checkIn,
      checkOut: r.checkOut,
      createdAt: r.createdAt,
      listing: {
        id: r.listingId,
        title: (r as any).listing?.title || null,
        owner: (r as any).listing?.owner ? { id: r.listing.owner.id, email: r.listing.owner.email } : null,
        createdAt: (r as any).listing?.createdAt || null,
      },
    }));

    return NextResponse.json({ reservations: out });
  } catch (err: any) {
    console.error('GET admin reservations error', err);
    return NextResponse.json({ error: err.message || 'Failed' }, { status: 500 });
  }
}
