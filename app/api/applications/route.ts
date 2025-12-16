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

    const apps = await prisma.landlordApplication.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
    return NextResponse.json({ applications: apps });
  } catch (err: any) {
    console.error("GET /api/applications error:", err);
    return NextResponse.json({ error: "Failed to fetch applications" }, { status: 500 });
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
    const responses = body.responses || {};

    const existing = await prisma.landlordApplication.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } });

    // If there's an existing application that isn't rejected, block re-submission
    if (existing && existing.status !== 'REJECTED') {
      return NextResponse.json({ error: 'Application already submitted' }, { status: 400 });
    }

    let app;
    if (existing && existing.status === 'REJECTED') {
      // Re-submit: update the existing record to PENDING with new responses
      app = await prisma.landlordApplication.update({
        where: { id: existing.id },
        data: { responses, status: 'PENDING', adminId: null },
      });
    } else {
      // Create new application
      app = await prisma.landlordApplication.create({ data: { userId, responses } });
    }

    // Notify admins (simple notification for now)
    const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
    await Promise.all(admins.map((a: any) =>
      prisma.notification.create({ data: { userId: a.id, type: 'REQUEST', message: `New landlord application from ${userId}` } })
    ));

    return NextResponse.json({ application: app }, { status: existing && existing.status === 'REJECTED' ? 200 : 201 });
  } catch (err: any) {
    console.error("POST /api/applications error:", err);
    return NextResponse.json({ error: "Failed to submit application" }, { status: 500 });
  }
}
