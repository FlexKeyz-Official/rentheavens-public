import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const listings = await prisma.rentHeavenUnit.findMany({
      where: { status: "APPROVED" },
      select: {
        id: true,
        title: true,
        image: true,
      },
    });

    return NextResponse.json({ listings });
  } catch (err) {
    console.error("Error fetching approved listings:", err);
    return NextResponse.json({ error: "Failed to fetch listings" }, { status: 500 });
  }
}
