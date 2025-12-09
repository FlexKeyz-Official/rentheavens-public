import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const header = req.headers.get("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/, "") : req.cookies.get("rh_token")?.value;
    
    if (!token) {
      console.warn("GET /api/admin/pending/applications: No token found");
      return new NextResponse(
        JSON.stringify({ error: "Unauthorized: No token provided" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }
    
    const payload = verifyToken(token) as any;
    if (!payload) {
      try {
        const preview = token && token.toString ? token.toString().substring(0, 40) + '...' : String(token);
        console.warn("GET /api/admin/pending/applications: Token verification failed. tokenPreview=", preview);
      } catch (e) {
        console.warn("GET /api/admin/pending/applications: Token verification failed (no preview available)");
      }
      return new NextResponse(
        JSON.stringify({ error: "Unauthorized: Invalid token" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    console.log("Token payload:", { id: payload.id, role: payload.role });
    const role = payload.role;
    if (role !== 'ADMIN') {
      console.warn("GET /api/admin/pending/applications: User is not ADMIN, role:", role, "payload:", payload);
      return new NextResponse(
        JSON.stringify({ error: "Forbidden: Admin access required", role }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );
    }

    const apps = await prisma.landlordApplication.findMany({ 
      where: { status: 'PENDING' }, 
      include: { applicant: true }, 
      orderBy: { createdAt: 'desc' } 
    });
    
    return new NextResponse(
      JSON.stringify({ applications: apps }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("GET /api/admin/pending/applications error:", err);
    return new NextResponse(
      JSON.stringify({ error: "Internal server error", details: err.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const header = req.headers.get("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/, "") : req.cookies.get("rh_token")?.value;
    
    if (!token) {
      console.warn("POST /api/admin/pending/applications: No token found");
      return new NextResponse(
        JSON.stringify({ error: "Unauthorized: No token provided" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }
    
    const payload = verifyToken(token) as any;
    if (!payload) {
      try {
        const preview = token && token.toString ? token.toString().substring(0, 40) + '...' : String(token);
        console.warn("POST /api/admin/pending/applications: Token verification failed. tokenPreview=", preview);
      } catch (e) {
        console.warn("POST /api/admin/pending/applications: Token verification failed (no preview available)");
      }
      return new NextResponse(
        JSON.stringify({ error: "Unauthorized: Invalid token" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }
    
    const role = payload.role;
    if (role !== 'ADMIN') {
      console.warn("POST /api/admin/pending/applications: User is not ADMIN, role:", role);
      return new NextResponse(
        JSON.stringify({ error: "Forbidden: Admin access required", role }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );
    }

    const userId = payload.id;
    const body = await req.json();
    const id = body.id as string | undefined;
    const action = (body.action || "").toString().toUpperCase();
    
    if (!id || !action) {
      console.warn("POST /api/admin/pending/applications: Missing fields. id:", id, "action:", action);
      return new NextResponse(
        JSON.stringify({ error: "Missing fields: id and action required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const app = await prisma.landlordApplication.findUnique({ where: { id }, include: { applicant: true } });
    if (!app) {
      console.warn("POST /api/admin/pending/applications: Application not found. id:", id);
      return new NextResponse(
        JSON.stringify({ error: "Application not found" }),
        { status: 404, headers: { "Content-Type": "application/json" } }
      );
    }

    if (action === 'APPROVE') {
      await prisma.landlordApplication.update({ where: { id }, data: { status: 'APPROVED', adminId: userId } });
      await prisma.user.update({ where: { id: app.userId }, data: { role: 'LANDLORD' } });
      await prisma.notification.create({ data: { userId: app.userId, type: 'APPROVAL', message: 'Your landlord application has been approved.' } });
      return new NextResponse(
        JSON.stringify({ ok: true }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    if (action === 'REJECT') {
      await prisma.landlordApplication.update({ where: { id }, data: { status: 'REJECTED', adminId: userId } });
      await prisma.notification.create({ data: { userId: app.userId, type: 'SYSTEM', message: 'Your landlord application has been rejected.' } });
      return new NextResponse(
        JSON.stringify({ ok: true }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    return new NextResponse(
      JSON.stringify({ error: 'Unknown action' }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("POST /api/admin/pending/applications error:", err);
    return new NextResponse(
      JSON.stringify({ error: "Internal server error", details: err.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
