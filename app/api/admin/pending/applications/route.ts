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
    const role = (payload as any).role || (payload as any).role;
    if (role !== 'ADMIN') return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const apps = await prisma.landlordApplication.findMany({ where: { status: 'PENDING' }, include: { applicant: true }, orderBy: { createdAt: 'desc' } });
    return NextResponse.json({ applications: apps });
  } catch (err: any) {
    console.error("GET /api/admin/pending/applications error:", err);
    return NextResponse.json({ error: "Failed to fetch pending applications" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const header = req.headers.get("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/, "") : req.cookies.get("rh_token")?.value;
    const payload = token ? verifyToken(token) : null;
    if (!payload) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = (payload as any).userId || (payload as any).id;
    const role = (payload as any).role || (payload as any).role;
    if (role !== 'ADMIN') return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const id = body.id as string | undefined;
    const action = (body.action || "").toString().toUpperCase();
    if (!id || !action) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

    const app = await prisma.landlordApplication.findUnique({ where: { id }, include: { applicant: true } });
    if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });

    if (action === 'APPROVE') {
      await prisma.landlordApplication.update({ where: { id }, data: { status: 'APPROVED', adminId: userId } });
      await prisma.user.update({ where: { id: app.userId }, data: { role: 'LANDLORD' } });
      await prisma.notification.create({ data: { userId: app.userId, type: 'APPROVAL', message: 'Your landlord application has been approved.' } });
      return NextResponse.json({ ok: true });
    }

    if (action === 'REJECT') {
      await prisma.landlordApplication.update({ where: { id }, data: { status: 'REJECTED', adminId: userId } });
      await prisma.notification.create({ data: { userId: app.userId, type: 'SYSTEM', message: 'Your landlord application has been rejected.' } });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    console.error("POST /api/admin/pending/applications error:", err);
    return NextResponse.json({ error: "Failed to process application" }, { status: 500 });
  }
}
