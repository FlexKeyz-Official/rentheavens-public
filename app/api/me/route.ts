// app/api/me/route.ts
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    // Support Authorization header fallback or cookie
    const headerAuth = req.headers.get("authorization") || "";
    const bearerToken = headerAuth.startsWith("Bearer ") ? headerAuth.replace(/^Bearer\s+/i, "") : undefined;

    const cookie = req.headers.get("cookie") || "";
    const cookieToken = cookie
      .split("; ")
      .find((row) => row.startsWith("rh_token="))
      ?.split("=")[1];

    const token = bearerToken || cookieToken;

    if (!token) {
      return NextResponse.json({ error: "Unauthorized - no token" }, { status: 401 });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: string;
      role: string;
    };

    if (!decoded.id) {
      return NextResponse.json({ error: "Invalid token payload" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { 
        id: true, 
        email: true, 
        role: true,
        createdAt: true,
        updatedAt: true
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      ...user,
      role: user.role // Explicitly include role in response
    });
  } catch (err: any) {
    console.error("❌ /api/me ERROR:", err);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
