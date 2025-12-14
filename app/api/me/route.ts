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
        isAmbassador: true,
        createdAt: true,
        updatedAt: true,
        firstName: true,
        lastName: true,
        phone: true,
        userLocation: true,
        avatarUrl: true,
        language: true,
        region: true,
        paymentMethod: true,
        paystackAccount: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Return user wrapped in an object for client compatibility
    return NextResponse.json({ user });
  } catch (err: any) {
    // Provide clearer diagnostics in development; keep generic in production
    console.error("❌ /api/me ERROR:", err?.stack || err?.message || err);
    if (process.env.NODE_ENV === 'development') {
      return NextResponse.json({ error: (err as any)?.message || String(err) }, { status: 500 });
    }
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function PATCH(req: Request) {
  try {
    const headerAuth = req.headers.get("authorization") || "";
    const bearerToken = headerAuth.startsWith("Bearer ") ? headerAuth.replace(/^Bearer\s+/i, "") : undefined;

    const cookie = req.headers.get("cookie") || "";
    const cookieToken = cookie
      .split("; ")
      .find((row) => row.startsWith("rh_token="))
      ?.split("=")[1];

    const token = bearerToken || cookieToken;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    const userId = decoded?.id || decoded?.userId;
    if (!userId) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const body = await req.json();
    const { fullName, firstName, lastName, phone, userLocation, avatarUrl, language, region, paymentMethod, paystackAccount } = body || {};

    let updateData: any = {};
    if (firstName) updateData.firstName = String(firstName);
    if (lastName) updateData.lastName = String(lastName);
    if (phone !== undefined) updateData.phone = phone ? String(phone) : null;
    if (userLocation !== undefined) updateData.userLocation = userLocation ? String(userLocation) : null;
    if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl ? String(avatarUrl) : null;
    if (language) updateData.language = String(language);
    if (region) updateData.region = String(region);
    if (paymentMethod) updateData.paymentMethod = String(paymentMethod);
    if (paystackAccount) updateData.paystackAccount = String(paystackAccount);

    if (fullName && !firstName && !lastName) {
      const parts = String(fullName).trim().split(/\s+/);
      updateData.firstName = parts.shift() || "";
      updateData.lastName = parts.join(" ") || "";
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
    }

    const updated = await prisma.user.update({ where: { id: userId }, data: updateData, select: { id: true, email: true, firstName: true, lastName: true, phone: true, userLocation: true, avatarUrl: true, language: true, region: true, paymentMethod: true, paystackAccount: true } });
    return NextResponse.json({ success: true, user: updated });
  } catch (err: any) {
    console.error("/api/me PATCH error:", err);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
