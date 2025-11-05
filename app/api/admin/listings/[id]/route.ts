import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

function verifyAdmin(req: NextRequest) {
  // Accept token from cookie or Authorization header
  const cookieToken = req.cookies.get("rh_token")?.value;
  const header = req.headers.get("authorization") || "";
  const bearerToken = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/i, "") : undefined;

  const token = cookieToken || bearerToken;
  if (!token) throw new Error("Unauthorized");

  const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { role?: string };
  if (decoded.role !== "ADMIN") throw new Error("Forbidden");

  return decoded;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    verifyAdmin(req);
  const { id } = await params;
    const updates = await req.json();

    // Clean and validate the updates
    const validUpdates: Record<string, any> = {};
    
    // Status updates
    if (updates.status) {
      if (!["APPROVED", "REJECTED", "PENDING"].includes(updates.status)) {
        return NextResponse.json({ error: "Invalid status value" }, { status: 400 });
      }
      validUpdates.status = updates.status;
    }

    // Handle isPopular toggle
    if (typeof updates.isPopular === "boolean") {
      validUpdates.isPopular = updates.isPopular;
    }

    // Handle basic field updates
    if (updates.title) validUpdates.title = updates.title.trim();
    if (updates.location && typeof updates.location === "string") {
      const locVal = updates.location.trim();
      if (locVal.includes(",")) {
        // create new Location and connect
        const [country, city, town] = locVal.split(",").map((s: string) => s.trim());
        const created = await prisma.location.create({ data: { country, city, town } });
        validUpdates.location = { connect: { id: created.id } };
      } else {
        // assume it's a location id
        validUpdates.location = { connect: { id: locVal } };
      }
    }
    if (typeof updates.price === "number" && updates.price > 0) {
      validUpdates.price = updates.price;
    }

    // Category update (optional)
    if (updates.categoryId && typeof updates.categoryId === "string") {
      validUpdates.categoryId = updates.categoryId;
    }

    if (Object.keys(validUpdates).length === 0) {
      return NextResponse.json({ error: "No valid updates provided" }, { status: 400 });
    }

    const updated = await prisma.rentHeavenUnit.update({
      where: { id },
      data: validUpdates,
    });

    return NextResponse.json({ success: true, updated });
  } catch (err: any) {
    console.error("PATCH ERROR:", err);
    return NextResponse.json({ error: err.message || "Failed to update" }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    verifyAdmin(req);
  const { id } = await params;

    await prisma.rentHeavenUnit.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE ERROR:", err);
    return NextResponse.json({ error: err.message || "Failed to delete" }, { status: 400 });
  }
}
