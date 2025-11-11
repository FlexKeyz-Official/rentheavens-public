import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const landlords = await prisma.user.findMany({
      where: { role: 'LANDLORD' },
      select: { id: true, email: true },
      orderBy: { email: 'asc' },
    });

    return NextResponse.json({ landlords });
  } catch (err: any) {
    console.error('GET /api/landlords error:', err);
    return NextResponse.json({ error: 'Failed to fetch landlords' }, { status: 500 });
  }
}
