import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const header = req.headers.get("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/, "") : req.cookies.get("rh_token")?.value;
    const payload = token ? verifyToken(token) : null;
    if (!payload) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (payload as any).userId || (payload as any).id;

    const favs = await prisma.favorite.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { unit: true },
    });

    return NextResponse.json({ favorites: favs });
  } catch (err: any) {
    console.error("GET /api/favorites error:", err);
    return NextResponse.json({ error: "Failed to fetch favorites" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const header = req.headers.get("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/, "") : req.cookies.get("rh_token")?.value;
    const payload = token ? verifyToken(token) : null;
    if (!payload) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (payload as any).userId || (payload as any).id;

    const body = await req.json();
    const listingId = body.listingId as string | undefined;
    if (!listingId) return NextResponse.json({ error: "Missing listingId" }, { status: 400 });

    const existing = await prisma.favorite.findFirst({ where: { userId, unitId: listingId } });
    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } });
      return NextResponse.json({ removed: true });
    }

    const fav = await prisma.favorite.create({ data: { userId, unitId: listingId } });
    
    // record engagement
    await prisma.userEngagement.create({ data: { userId, actionType: "FAVORITE" } });

    return NextResponse.json({ favorite: fav }, { status: 201 });
  } catch (err: any) {
    console.error("POST /api/favorites error:", err);
    return NextResponse.json({ error: "Failed to toggle favorite" }, { status: 500 });
  }
}
