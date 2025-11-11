import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const listings = await prisma.rentHeavenUnit.findMany({
      where: { status: "PENDING" },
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
        user: { email: l.owner.email },
        location: loc ? `${loc.country}, ${loc.city}, ${loc.town}` : "Unknown",
      };
    });

    return NextResponse.json({ listings: formatted });
  } catch (error: any) {
    console.error("Error fetching pending listings:", error);
    return NextResponse.json(
      { error: "Failed to fetch pending listings" },
      { status: 500 }
    );
  }
}
