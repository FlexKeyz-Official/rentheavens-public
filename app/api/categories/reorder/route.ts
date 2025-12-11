import { NextResponse, NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET!;

export const runtime = "nodejs";

export async function PATCH(req: NextRequest) {
  try {
    const cookieToken = req.cookies.get("rh_token")?.value;
    const header = req.headers.get("authorization") || "";
    const bearerToken = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/i, "") : undefined;
    const token = cookieToken || bearerToken;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    if (!decoded || decoded.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const { orderedIds } = body;

    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return NextResponse.json({ error: "orderedIds must be a non-empty array" }, { status: 400 });
    }

    const updatePromises = orderedIds.map((id: string, index: number) =>
      prisma.category.update({ where: { id }, data: { order: index } })
    );
    await Promise.all(updatePromises);

    return NextResponse.json({ success: true, message: "Categories reordered successfully" });
  } catch (err: any) {
    console.error("Categories reorder error:", err);
    return NextResponse.json({ error: err.message || "Failed to reorder categories" }, { status: 500 });
  }
}
