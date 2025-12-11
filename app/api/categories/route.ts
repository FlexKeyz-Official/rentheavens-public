import { NextResponse, NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const JWT_SECRET = process.env.JWT_SECRET!;

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const runtime = "nodejs";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({ orderBy: [{ order: "asc" }, { createdAt: "desc" }] });

    // Augment categories with filesystem image if present
    const augmented = categories.map((c: any) => {
      try {
        const slug = slugify(c.name || "");
        const folder = `${slug}-${c.id}`;
        const dir = path.join(process.cwd(), "public/categories", folder);
        
        if (fs.existsSync(dir)) {
          const files = fs.readdirSync(dir).filter(Boolean);
          const images = files.map((f) => `/categories/${folder}/${f}`);
          return { ...c, images, image: c.image || images[0] };
        }
      } catch (e) {
        console.warn(`Error processing category ${c.name} images:`, e);
      }
      return { ...c, images: [], image: c.image || null };
    });

    return NextResponse.json({ categories: augmented });
  } catch (err: any) {
    console.error("Categories GET Error:", err);
    return NextResponse.json({ error: "Failed to read categories" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const cookieToken = req.cookies.get("rh_token")?.value;
    const header = req.headers.get("authorization") || "";
    const bearerToken = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/i, "") : undefined;
    const token = cookieToken || bearerToken;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    if (!decoded || decoded.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const formData = await req.formData();
    const name = formData.get("name")?.toString() || "";
    const description = formData.get("description")?.toString() || null;

    if (!name) return NextResponse.json({ error: "Missing category name" }, { status: 400 });

    const category = await prisma.category.create({
      data: { name: name.trim(), description: description?.trim() || null, order: 0 },
    });

    // Cloudflare R2 config
    const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID || "";
    const CLOUDFLARE_ACCESS_KEY_ID = process.env.CLOUDFLARE_ACCESS_KEY_ID || "";
    const CLOUDFLARE_SECRET_ACCESS_KEY = process.env.CLOUDFLARE_SECRET_ACCESS_KEY || "";
    const CLOUDFLARE_BUCKET_NAME = process.env.CLOUDFLARE_BUCKET_NAME || "";
    const CLOUDFLARE_BUCKET_URL = process.env.CLOUDFLARE_BUCKET_URL || "";
    const R2_ENABLED = !!(CLOUDFLARE_BUCKET_NAME && CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_ACCESS_KEY_ID && CLOUDFLARE_SECRET_ACCESS_KEY);

    const uploadDir = path.join(process.cwd(), "public/categories", `${slugify(name)}-${category.id}`);
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    let updatedCategory: any = category;

    for (const entry of formData.entries()) {
      const [key, value] = entry as [string, any];
      if (value && typeof value === "object" && typeof value.arrayBuffer === "function") {
        const originalName = (value.name as string) || `${Date.now()}.jpg`;
        const safeName = originalName.replace(/[^a-zA-Z0-9.\-]/g, "_");
        const filename = `image-${Date.now()}-${safeName}`;
        const arrayBuffer = await value.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        if (R2_ENABLED) {
          try {
            const endpoint = `https://${CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`;
            const s3 = new S3Client({ region: "auto", endpoint, credentials: { accessKeyId: CLOUDFLARE_ACCESS_KEY_ID, secretAccessKey: CLOUDFLARE_SECRET_ACCESS_KEY } });
            const keyName = `categories/${slugify(name)}-${category.id}/${filename}`;
            await s3.send(new PutObjectCommand({ Bucket: CLOUDFLARE_BUCKET_NAME, Key: keyName, Body: buffer, ContentType: value.type || "application/octet-stream" }));
            const publicBase = CLOUDFLARE_BUCKET_URL || `https://${CLOUDFLARE_BUCKET_NAME}.${CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`;
            const publicPath = `${publicBase}/${keyName}`;
            updatedCategory = await prisma.category.update({ where: { id: category.id }, data: { image: publicPath } });
            break;
          } catch (r2Err) {
            console.error("R2 upload failed, falling back to local write:", r2Err);
          }
        }

        const filepath = path.join(uploadDir, filename);
        fs.writeFileSync(filepath, buffer);
        const publicPath = `/categories/${slugify(name)}-${category.id}/${filename}`;
        updatedCategory = await prisma.category.update({ where: { id: category.id }, data: { image: publicPath } });
        break;
      }
    }

    return NextResponse.json({ success: true, category: updatedCategory }, { status: 201 });
  } catch (err: any) {
    console.error("Categories POST Error:", err);
    if (err.name === "JsonWebTokenError") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (err.code === "P2002") return NextResponse.json({ error: "Category name already exists" }, { status: 400 });
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}
