import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { ListingStatus } from "@prisma/client";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const status = (searchParams.get("status") || "PENDING") as ListingStatus;

  const listings = await prisma.rentHeavenUnit.findMany({
    where: { status },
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
