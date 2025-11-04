// app/api/admin/listings/reject/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: "Listing ID required" }, { status: 400 });

  try {
    const listing = await prisma.rentHeavenUnit.update({
      where: { id },
      data: { status: "REJECTED" },
    });
    return NextResponse.json({ listing });
  } catch (err) {
    console.error(err);
    return NextResponse.error();
  }
}
