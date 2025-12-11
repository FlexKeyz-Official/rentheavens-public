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

    // Accept either JSON or multipart/form-data (formData)
    const contentType = req.headers.get("content-type") || "";

    const updates: Record<string, any> = {};

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const name = formData.get("name")?.toString();
      const description = formData.get("description")?.toString();
      if (name) updates.name = name.trim();
      if (typeof description === "string") updates.description = description.trim() || null;

      // handle file - only process if a real file was uploaded
      const imageFile = formData.get("image");
      if (imageFile && typeof imageFile === "object" && "arrayBuffer" in imageFile) {
        const file = imageFile as File;
        // Check if it's a real file (has size and name)
        if (file.size > 0 && file.name) {
          const originalName = file.name || `${Date.now()}.jpg`;
          const safeName = originalName.replace(/[^a-zA-Z0-9.\-]/g, "_");
          const filename = `image-${Date.now()}-${safeName}`;

          // build path: public/categories/<slug>-<id>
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
      // Only update image if explicitly provided in JSON body
      if (typeof body.image === "string") updates.image = body.image;
    }

    if (Object.keys(updates).length === 0) return NextResponse.json({ error: "No valid updates provided" }, { status: 400 });

    // Try to update the DB. If Prisma schema/client doesn't include `image` yet
    // (common during dev when `prisma db push` failed), retry without the image
    // field so the request doesn't fail — the image is already saved to disk.
    try {
      const updated = await (prisma as any).category.update({ where: { id }, data: updates });
      return NextResponse.json({ success: true, category: updated });
    } catch (err: any) {
      // handle unknown-argument validation error for image field
      const msg = String(err?.message || "").toLowerCase();
      if (updates.image && (msg.includes("unknown argument `image`") || msg.includes("unknown arg `image`") || msg.includes("unknown field `image`") || msg.includes("argument `image`"))) {
        // remove image and retry
        const { image, ...dbOnly } = updates;
        try {
          const updated = await (prisma as any).category.update({ where: { id }, data: dbOnly });
          return NextResponse.json({ success: true, category: updated, note: "image saved to disk but not persisted to DB (schema mismatch)" });
        } catch (err2: any) {
          console.error("Retry PATCH without image failed:", err2);
          return NextResponse.json({ error: err2?.message || "Failed to update category" }, { status: 400 });
        }
      }

      // otherwise rethrow / return error
      console.error("PATCH /api/categories/[id] error (db update):", err);
      return NextResponse.json({ error: err?.message || "Failed to update category" }, { status: 400 });
    }
  } catch (err: any) {
    console.error("PATCH /api/categories/[id] error:", err);
    return NextResponse.json({ error: err.message || "Failed to update category" }, { status: 400 });
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    // `params` may be a Promise in Next.js 16; unwrap it with await
    const { id } = await params as { id?: string };
    console.log("GET /api/categories/[id] called with id:", id);

    if (!id) {
      console.warn("GET /api/categories/[id] called without id (undefined)");
      return NextResponse.json({ error: "Category id is required" }, { status: 400 });
    }
    
    try {
      const category = await (prisma as any).category.findUnique({ where: { id } });
      if (!category) {
        console.warn("Category not found for id:", id);
        return NextResponse.json({ error: "Category not found" }, { status: 404 });
      }
      return NextResponse.json({ category });
    } catch (dbError: any) {
      // Check if it's a connection error
      if (dbError?.message?.toLowerCase().includes('connection') || 
          dbError?.message?.toLowerCase().includes('closed')) {
        console.error("Database connection error, attempting to reconnect...");
        
        // Try to reconnect
        const reconnected = await import('@/lib/prisma').then(({ connectPrisma }) => connectPrisma());
        if (!reconnected) {
          console.error("Failed to reconnect to database after multiple attempts");
          return NextResponse.json({ 
            error: "Database connection error", 
            details: "Server is temporarily unavailable"
          }, { status: 503 });
        }
        
        // Retry the query after reconnecting
        const category = await (prisma as any).category.findUnique({ where: { id } });
        if (!category) {
          return NextResponse.json({ error: "Category not found" }, { status: 404 });
        }
        return NextResponse.json({ category });
      }
      
      throw dbError; // Re-throw if it's not a connection error
    }
  } catch (err: any) {
    console.error("GET /api/categories/[id] error:", err, err?.stack);
    return NextResponse.json({ 
      error: err?.message || "Failed to fetch category",
      details: String(err)
    }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    verifyAdmin(req);
    const { id } = await params;

    // delete DB record
    await (prisma as any).category.delete({ where: { id } });

    // remove filesystem folder if exists
    try {
      const possibleDirs = fs.readdirSync(path.join(process.cwd(), "public/categories"));
      for (const d of possibleDirs) {
        if (d.endsWith(`-${id}`)) {
          const target = path.join(process.cwd(), "public/categories", d);
          fs.rmSync(target, { recursive: true, force: true });
        }
      }
    } catch (e) {
      // ignore fs errors
      console.warn("Failed to remove category folder", e);
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/categories/[id] error:", err);
    return NextResponse.json({ error: err.message || "Failed to delete category" }, { status: 400 });
  }
}
