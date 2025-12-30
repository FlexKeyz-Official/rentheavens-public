import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "default_secret_key";

function verifyAdmin(req: NextRequest) {
  const cookieToken = req.cookies.get("rh_token")?.value;
  const header = req.headers.get("authorization") || "";
  const bearerToken = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/i, "") : undefined;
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

export async function PATCH(req: NextRequest) {
  try {
    verifyAdmin(req);

    const { searchParams } = new URL(req.url);
    // when calling path /api/admin/listings/:id the dynamic segment is the pathname, but Next exposes it via params in folder-level route
    // however `req.url` contains the full path; extract id from pathname as fallback
    let id = searchParams.get("id");
    if (!id) {
      // attempt to derive id from pathname
      const parts = new URL(req.url).pathname.split("/").filter(Boolean);
      // expected parts: ["api","admin","listings",":id"]
      if (parts.length >= 4) id = parts[3];
    }

    if (!id) {
      return NextResponse.json({ error: "Listing ID required" }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const updates: Record<string, any> = {};

    if (body.status !== undefined) {
      const status = String(body.status);
      if (!["PENDING", "APPROVED", "REJECTED"].includes(status)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }
      updates.status = status;
    }

    if (body.isPopular !== undefined) {
      updates.isPopular = Boolean(body.isPopular);
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    }

    const updated = await prisma.rentHeavenUnit.update({ where: { id }, data: updates });

    return NextResponse.json(updated);
  } catch (err: any) {
    console.error("PATCH /api/admin/listings/[id] error:", err);
    return NextResponse.json({ error: err.message || "Failed to update listing" }, { status: err.message?.includes("Unauthorized") ? 401 : err.message?.includes("Forbidden") ? 403 : 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    verifyAdmin(req);
    // return single listing by id
    const { searchParams } = new URL(req.url);
    let id = searchParams.get("id");
    if (!id) {
      const parts = new URL(req.url).pathname.split("/").filter(Boolean);
      if (parts.length >= 4) id = parts[3];
    }
    if (!id) return NextResponse.json({ error: "Listing ID required" }, { status: 400 });
    const l = await prisma.rentHeavenUnit.findUnique({ where: { id }, include: { owner: { select: { email: true, firstName: true, lastName: true } }, location: true } });
    if (!l) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(l);
  } catch (err: any) {
    console.error("GET /api/admin/listings/[id] error:", err);
    return NextResponse.json({ error: err.message || "Failed to fetch listing" }, { status: 500 });
  }
}
