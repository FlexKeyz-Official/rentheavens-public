import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { ListingStatus } from "@prisma/client";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = (searchParams.get("status") || "PENDING") as ListingStatus;

    // Temporary diagnostic logging to help debug client fetch issues
    try {
      const cookieHeader = req.headers.get('cookie') || '';
      const authHeader = req.headers.get('authorization') || '';
      console.info(`GET /api/admin/listings called - status=${status} cookiePresent=${!!cookieHeader} authHeaderPresent=${!!authHeader}`);
    } catch (logErr) {
      console.warn('Could not log request headers for /api/admin/listings', logErr);
    }

    const listings = await prisma.rentHeavenUnit.findMany({
      where: { status },
      include: {
        owner: { select: { email: true } },
        location: true,
      },
      orderBy: { createdAt: "desc" },
    });

    console.info(`/api/admin/listings - found ${listings.length} listings for status=${status}`);

    const formatted = listings.map((l: typeof listings[number]) => {
      const loc = l.location as
        | { country: string; city: string; town: string }
        | null
        | undefined;

      // owner may be null; guard access and provide null for email when not present
      const ownerEmail = l?.owner?.email ?? null;

      return {
        id: l.id,
        title: l.title,
        price: l.price,
        pricePeriod: l.pricePeriod,
        status: l.status,
        image: l.image,
        user: { email: ownerEmail },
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
