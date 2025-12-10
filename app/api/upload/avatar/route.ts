// app/api/upload/avatar/route.ts — Upload profile avatar to R2
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";
import { uploadToR2 } from "@/lib/r2";

export async function POST(req: Request) {
  try {
    // Auth
    const headerAuth = req.headers.get("authorization") || "";
    const bearerToken = headerAuth.startsWith("Bearer ")
      ? headerAuth.replace(/^Bearer\s+/i, "")
      : undefined;

    const cookie = req.headers.get("cookie") || "";
    const cookieToken = cookie
      .split("; ")
      .find((row) => row.startsWith("rh_token="))
      ?.split("=")[1];

    const token = bearerToken || cookieToken;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    const userId = decoded?.id || decoded?.userId;
    if (!userId) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    // Parse multipart form data
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Allowed: JPG, PNG, GIF, WEBP" },
        { status: 400 }
      );
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: "File too large. Max 5MB" },
        { status: 400 }
      );
    }

    // Read file as buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Determine extension
    const ext = file.type.split("/")[1] || "jpg";
    const key = `avatars/${userId}-${Date.now()}.${ext}`;

    // Upload to R2
    const url = await uploadToR2(key, buffer, file.type);

    // Update user record
    await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: url },
    });

    return NextResponse.json({ success: true, url });
  } catch (err: any) {
    console.error("Avatar upload error:", err);
    return NextResponse.json(
      { error: err?.message || "Upload failed" },
      { status: 500 }
    );
  }
}
