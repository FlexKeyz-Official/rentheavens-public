// app/api/admin/pending-listings/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const listings = await prisma.rentHeavenUnit.findMany({
      where: { status: "PENDING" },
      select: {
        id: true,
        title: true,
        location: true,
        price: true,
        status: true,
        owner: { select: { email: true } }, // now "owner" instead of "user"
      },
    });

    return NextResponse.json({ listings });
  } catch (err) {
    console.error("❌ GET /api/admin/pending-listings error:", err);
    return NextResponse.json({ listings: [] }, { status: 500 });
  }
}
