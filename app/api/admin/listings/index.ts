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
        location: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const formatted = listings.map((l: typeof listings[number]) => {
      const loc = l.location as
        | { country: string; city: string; town: string }
        | null
        | undefined;

      return {
        id: l.id,
        title: l.title,
        price: l.price,
        status: l.status,
        image: l.image,
        user: { email: l.owner.email },
        location: loc
          ? `${loc.country}, ${loc.city}, ${loc.town}`
          : "Unknown",
      };
    });

    return NextResponse.json({ listings: formatted });
  } catch (error: any) {
    console.error("Error fetching listings:", error);
    return NextResponse.json(
      { error: "Failed to fetch listings" },
      { status: 500 }
    );
  }
}
