import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const now = new Date();
    const days: any[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      days.push(d);
    }

    const startDate = new Date(days[0]);
    startDate.setHours(0, 0, 0, 0);

    const events = await prisma.userEngagement.findMany({
      where: { createdAt: { gte: startDate } },
      select: { id: true, actionType: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    // Group by day
    const grouped: Record<string, number> = {};
    for (const d of days) {
      const key = d.toISOString().slice(0, 10);
      grouped[key] = 0;
    }

    for (const e of events) {
      const key = e.createdAt.toISOString().slice(0, 10);
      if (!grouped[key]) grouped[key] = 0;
      grouped[key]++;
    }

    const result = days.map((d) => ({ name: d.toLocaleDateString('en-US', { weekday: 'short' }), date: d.toISOString().slice(0,10), views: grouped[d.toISOString().slice(0,10)] || 0 }));

    return NextResponse.json({ data: result });
  } catch (err) {
    console.error('engagement api error', err);
    return NextResponse.json({ error: 'Failed to fetch engagement' }, { status: 500 });
  }
}
