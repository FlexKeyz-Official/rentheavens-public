import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";

function getTokenFromHeaders(req: Request) {
  const headerAuth = req.headers.get("authorization") || "";
  const bearerToken = headerAuth.startsWith("Bearer ") ? headerAuth.replace(/^Bearer\s+/, "") : undefined;
  const cookie = req.headers.get("cookie") || "";
  const cookieToken = cookie.split("; ").find((r) => r.startsWith("rh_token="))?.split("=")[1];
  return bearerToken || cookieToken;
}

export async function GET(req: Request) {
  try {
    const token = getTokenFromHeaders(req);
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    const userId = decoded?.id || decoded?.userId;
    if (!userId) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    // Fetch sessions for the user
    try {
      const sessions = await prisma.session.findMany({ where: { userId }, select: { id: true, userAgent: true, ip: true, createdAt: true, revoked: true, token: false } });
      return NextResponse.json({ sessions });
    } catch (e) {
      console.warn('Sessions table not available or error:', e);
      return NextResponse.json({ sessions: [] });
    }
  } catch (err: any) {
    console.error('/api/sessions GET error:', err);
    return NextResponse.json({ error: 'Failed to fetch sessions' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing session id' }, { status: 400 });

    const token = getTokenFromHeaders(req);
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    const userId = decoded?.id || decoded?.userId;
    if (!userId) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    // Delete the session if it belongs to the user
    const deleted = await prisma.session.deleteMany({ where: { id, userId } });
    if (deleted.count === 0) return NextResponse.json({ error: 'Not found or not allowed' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('/api/sessions DELETE error:', err);
    return NextResponse.json({ error: 'Failed to delete session' }, { status: 500 });
  }
}
