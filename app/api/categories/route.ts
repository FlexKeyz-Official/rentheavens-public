import { NextResponse, NextRequest } from "next/server";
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

export async function GET() {
  try {
    // Try to get categories from DB, but handle unreachable DB gracefully
    let categories = [];
    try {
      categories = await (prisma as any).category.findMany({ orderBy: { createdAt: "desc" } });
    } catch (dbErr: any) {
      // If DB is unreachable, log error but continue with empty array
      console.warn("Failed to query categories from DB:", dbErr?.message || dbErr);
      categories = [];
    }

    // Augment categories with filesystem image if present (useful when DB image not persisted yet)
    const augmented = categories.map((c: { name: any; id: any; }) => {
      try {
        const slug = slugify(c.name || "");
        const folder = `${slug}-${c.id}`;
        const dir = path.join(process.cwd(), "public/categories", folder);
        
        // Debug: Log folder path and existence
        console.log(`Looking for category images in: ${dir}`);
        console.log(`Folder exists: ${fs.existsSync(dir)}`);
        
        if (fs.existsSync(dir)) {
          const files = fs.readdirSync(dir).filter(Boolean);
          // Debug: Log found files
          console.log(`Found files: ${JSON.stringify(files)}`);
          
          const images = files.map((f) => `/categories/${folder}/${f}`);
          const result = { ...c, images, image: (c as any).image || images[0] };
          // Debug: Log final category with image
          console.log(`Category ${c.name} image path:`, result.image);
          return result;
        }
      } catch (e) {
        console.warn(`Error processing category ${c.name} images:`, e);
      }
      const result = { ...c, images: [], image: (c as any).image || null };
      console.log(`Category ${c.name} has no image:`, result);
      return result;
    });

    return NextResponse.json({ categories: augmented });
  } catch (err: any) {
    console.error("Categories GET Error:", err);
    return NextResponse.json({ error: "Failed to read categories" }, { status: 500 });
  }
}

// Accept multipart/form-data so admin can upload an image for the category
export async function POST(req: NextRequest) {
  try {
    // Accept token from cookie or Authorization header
    const cookieToken = req.cookies.get("rh_token")?.value;
    const header = req.headers.get("authorization") || "";
    const bearerToken = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/i, "") : undefined;

    const token = cookieToken || bearerToken;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    if (!decoded || decoded.role !== "ADMIN")
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    // Parse form data (App Router Request.formData())
    const formData = await req.formData();
    const name = formData.get("name")?.toString() || "";
    const description = formData.get("description")?.toString() || null;

    if (!name) return NextResponse.json({ error: "Missing category name" }, { status: 400 });

    // Create category first so we have an id for the folder
    const category = await (prisma as any).category.create({ data: { name: name.trim(), description: description?.trim() || null } });

    // Handle optional image file
    const uploadDir = path.join(process.cwd(), "public/categories", `${slugify(name)}-${category.id}`);
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    // Look for file entries in the formData
    for (const entry of formData.entries()) {
      const [key, value] = entry as [string, any];
      if (value && typeof value === "object" && typeof value.arrayBuffer === "function") {
        const originalName = (value.name as string) || `${Date.now()}.jpg`;
        const safeName = originalName.replace(/[^a-zA-Z0-9.\-]/g, "_");
        const filename = `image-${Date.now()}-${safeName}`;
        const filepath = path.join(uploadDir, filename);
        const arrayBuffer = await value.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        fs.writeFileSync(filepath, buffer);

        const publicPath = `/categories/${slugify(name)}-${category.id}/${filename}`;
        // Update category image and break (only first file used)
        try {
          await (prisma as any).category.update({ where: { id: category.id }, data: { image: publicPath } });
          (category as any).image = publicPath;
        } catch (e) {
          // If DB schema not yet updated (or other DB error), don't fail creation — return category with image path
          console.warn("Failed to persist category.image to DB:", e);
          (category as any).image = publicPath;
        }
        break;
      }
    }

    return NextResponse.json({ success: true, category }, { status: 201 });
  } catch (err: any) {
    console.error("Categories POST Error:", err);
    if (err.name === "JsonWebTokenError") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (err.code === "P2002") return NextResponse.json({ error: "Category name already exists" }, { status: 400 });
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}
