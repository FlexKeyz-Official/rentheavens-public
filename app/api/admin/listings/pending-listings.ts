import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  const listings = await prisma.rentHeavenUnit.findMany({
    where: { status: "PENDING" },
    include: { owner: { select: { email: true } } },
  });

  return NextResponse.json({
    listings: listings.map((l) => ({
      id: l.id,
      title: l.title,
      location: l.location,
      price: l.price,
      status: l.status,
      user: { email: l.owner.email },
    })),
  });
}
