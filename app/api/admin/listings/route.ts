import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "default_secret_key";

function verifyAdmin(req: NextRequest) {
  // Accept token from cookie or Authorization header
  const cookieToken = req.cookies.get("rh_token")?.value;
  const header = req.headers.get("authorization") || "";
  const bearerToken = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/i, "") : undefined;

  const token = cookieToken || bearerToken;
  if (!token) {
    throw new Error("Unauthorized");
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;
    if (payload.role !== "ADMIN") {
      throw new Error("Forbidden: Admin access required");
    }
    return payload;
  } catch (err: any) {
    throw new Error(err.message || "Invalid token");
  }
}

export async function GET(req: NextRequest) {
  try {
    verifyAdmin(req);

    const { searchParams } = new URL(req.url);
    const status = (searchParams.get("status") || "PENDING") as "PENDING" | "APPROVED" | "REJECTED";

    const listings = await prisma.rentHeavenUnit.findMany({
      where: { status },
      include: {
        owner: { select: { email: true, firstName: true, lastName: true } },
        location: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const formatted = listings.map((l: any) => {
      const loc = l.location
        ? `${l.location.country}, ${l.location.city}, ${l.location.town}`
        : "Unknown";

      const ownerName = l.owner
        ? `${l.owner.firstName || ""} ${l.owner.lastName || ""}`.trim() || l.owner.email
        : "Unknown";

      return {
        id: l.id,
        title: l.title,
        price: l.price,
        pricePeriod: l.pricePeriod,
        status: l.status,
        image: l.image,
        user: { email: l.owner?.email, name: ownerName },
        location: loc,
        createdAt: l.createdAt,
      };
    });

    return NextResponse.json(formatted, {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("GET /api/admin/listings error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch listings" },
      { status: err.message?.includes("Unauthorized") ? 401 : err.message?.includes("Forbidden") ? 403 : 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    verifyAdmin(req);

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Listing ID required" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { status } = body;

    if (!status || !["PENDING", "APPROVED", "REJECTED"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 }
      );
    }

    const updated = await prisma.rentHeavenUnit.update({
      where: { id },
      data: { status },
    });

    return NextResponse.json(updated, {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("PATCH /api/admin/listings error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to update listing" },
      { status: err.message?.includes("Unauthorized") ? 401 : err.message?.includes("Forbidden") ? 403 : 500 }
    );
  }
}
