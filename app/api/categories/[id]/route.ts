import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";

const JWT_SECRET = process.env.JWT_SECRET!;

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function verifyAdmin(req: NextRequest) {
  const cookieToken = req.cookies.get("rh_token")?.value;
  const header = req.headers.get("authorization") || "";
  const bearerToken = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/i, "") : undefined;

  const token = cookieToken || bearerToken;
  if (!token) throw new Error("Unauthorized");

  const decoded = jwt.verify(token, JWT_SECRET) as { role?: string };
  if (decoded.role !== "ADMIN") throw new Error("Forbidden");

  return decoded;
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    verifyAdmin(req);
    const { id } = await params;

    const contentType = req.headers.get("content-type") || "";
    const updates: Record<string, any> = {};

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const name = formData.get("name")?.toString();
      const description = formData.get("description")?.toString();
      if (name) updates.name = name.trim();
      if (typeof description === "string") updates.description = description.trim() || null;

      const imageFile = formData.get("image");
      if (imageFile && typeof imageFile === "object" && "arrayBuffer" in imageFile) {
        const file = imageFile as File;
        if (file.size > 0 && file.name) {
          const originalName = file.name || `${Date.now()}.jpg`;
          const safeName = originalName.replace(/[^a-zA-Z0-9.\-]/g, "_");
          const filename = `image-${Date.now()}-${safeName}`;
          const slug = slugify((updates.name as string) || "category");
          const folder = `${slug}-${id}`;
          const uploadDir = path.join(process.cwd(), "public/categories", folder);
          if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

          const filepath = path.join(uploadDir, filename);
          const arrayBuffer = await file.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          fs.writeFileSync(filepath, buffer);

          const publicPath = `/categories/${folder}/${filename}`;
          updates.image = publicPath;
        }
      }
    } else {
      const body = await req.json().catch(() => ({}));
      if (body.name) updates.name = body.name.trim();
      if (typeof body.description === "string") updates.description = body.description?.trim() || null;
      if (typeof body.image === "string") updates.image = body.image;
    }

    if (Object.keys(updates).length === 0) return NextResponse.json({ error: "No valid updates provided" }, { status: 400 });

    const updated = await prisma.category.update({ where: { id }, data: updates });
    return NextResponse.json({ success: true, category: updated });
  } catch (err: any) {
    console.error("PATCH /api/categories/[id] error:", err);
    return NextResponse.json({ error: err.message || "Failed to update category" }, { status: 400 });
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!id) return NextResponse.json({ error: "Category id is required" }, { status: 400 });

    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) return NextResponse.json({ error: "Category not found" }, { status: 404 });

    return NextResponse.json({ category });
  } catch (err: any) {
    console.error("GET /api/categories/[id] error:", err);
    return NextResponse.json({ error: err?.message || "Failed to fetch category" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    verifyAdmin(req);
    const { id } = await params;

    const deleted = await prisma.category.delete({ where: { id } });

    try {
      const possibleDirs = fs.readdirSync(path.join(process.cwd(), "public/categories"));
      for (const d of possibleDirs) {
        if (d.endsWith(`-${id}`)) {
          const target = path.join(process.cwd(), "public/categories", d);
          fs.rmSync(target, { recursive: true, force: true });
        }
      }
    } catch (e) {
      console.warn("Failed to remove category folder", e);
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/categories/[id] error:", err);
    return NextResponse.json({ error: err.message || "Failed to delete category" }, { status: 400 });
  }
}
