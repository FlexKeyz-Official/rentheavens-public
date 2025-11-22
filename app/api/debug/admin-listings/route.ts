import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  // Only expose in non-production env to avoid accidental leaks
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not available in production' }, { status: 403 });
  }

  try {
    const listings = await prisma.rentHeavenUnit.findMany({ include: { owner: { select: { id: true, email: true } }, location: true } });
    return NextResponse.json({ listings });
  } catch (err: any) {
    console.error('GET /api/debug/admin-listings error:', err);
    return NextResponse.json({ error: 'Failed to fetch debug listings' }, { status: 500 });
  }
}
