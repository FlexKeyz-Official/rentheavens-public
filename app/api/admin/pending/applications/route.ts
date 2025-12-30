import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "default_secret_key";

function verifyAdmin(req: NextRequest) {
  const cookieToken = req.cookies.get("rh_token")?.value;
  const header = req.headers.get("authorization") || "";
  const bearerToken = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/, "") : undefined;
  const token = cookieToken || bearerToken;
  if (!token) throw new Error("Unauthorized");
  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;
    if (payload.role !== "ADMIN") throw new Error("Forbidden: Admin access required");
    return payload;
  } catch (err: any) {
    throw new Error(err.message || "Invalid token");
  }
}

export async function GET(req: NextRequest) {
  try {
    verifyAdmin(req);
    const apps = await prisma.landlordApplication.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      include: { applicant: { select: { id: true, email: true, firstName: true, lastName: true } } },
    });
    return NextResponse.json({ applications: apps });
  } catch (err: any) {
    console.error("GET /api/admin/pending/applications error:", err);
    return NextResponse.json({ error: err.message || "Unauthorized" }, { status: err.message?.includes("Unauthorized") ? 401 : err.message?.includes("Forbidden") ? 403 : 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload = verifyAdmin(req);
    const body = await req.json().catch(() => ({}));
    const id = body.id as string | undefined;
    const action = (body.action || "").toString().toUpperCase();

    if (!id || !["APPROVE", "REJECT"].includes(action)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const app = await prisma.landlordApplication.findUnique({ where: { id } });
    if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const updates: any = {};
    if (action === "APPROVE") {
      updates.status = "APPROVED";
    } else {
      updates.status = "REJECTED";
    }
    updates.adminId = (payload as any).userId || (payload as any).id || null;

    const updated = await prisma.landlordApplication.update({ where: { id }, data: updates });

    return NextResponse.json({ application: updated });
  } catch (err: any) {
    console.error("POST /api/admin/pending/applications error:", err);
    return NextResponse.json({ error: err.message || "Failed to update application" }, { status: err.message?.includes("Unauthorized") ? 401 : err.message?.includes("Forbidden") ? 403 : 500 });
  }
}
