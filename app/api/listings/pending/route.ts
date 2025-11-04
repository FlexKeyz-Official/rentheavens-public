// app/api/admin/listings/pending/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const listings = await prisma.rentHeavenUnit.findMany({
      where: { status: "PENDING" },
      include: {
        owner: { select: { email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ listings });
  } catch (err) {
    console.error(err);
    return NextResponse.error();
  }
}
