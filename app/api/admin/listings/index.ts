import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { ListingStatus } from "@prisma/client";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = (searchParams.get("status") || "PENDING") as ListingStatus;

    const listings = await prisma.rentHeavenUnit.findMany({
      where: { status },
      include: {
        owner: { select: { email: true } },
        location: true, // ✅ include location relation
      },
      orderBy: { createdAt: "desc" },
    });

    const formatted = listings.map((l) => ({
      id: l.id,
      title: l.title,
      price: l.price,
      status: l.status,
      image: l.image,
      user: { email: l.owner.email },
      location: l.location
        ? `${l.location.country}, ${l.location.city}, ${l.location.town}`
        : "Unknown", // ✅ safe fallback if no location
    }));

    return NextResponse.json({ listings: formatted });
  } catch (error: any) {
    console.error("Error fetching listings:", error);
    return NextResponse.json(
      { error: "Failed to fetch listings" },
      { status: 500 }
    );
  }
}
