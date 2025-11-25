import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";
import { S3Client, DeleteObjectsCommand } from "@aws-sdk/client-s3";

export const runtime = "nodejs";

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

  const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { role?: string };
  if (decoded.role !== "ADMIN") throw new Error("Forbidden");

  return decoded;
}

const R2_BUCKET = process.env.CF_R2_BUCKET || process.env.R2_BUCKET || "";
const R2_ACCOUNT_ID = process.env.CF_R2_ACCOUNT_ID || process.env.R2_ACCOUNT_ID || "";
const R2_ACCESS_KEY_ID = process.env.CF_R2_ACCESS_KEY_ID || process.env.R2_ACCESS_KEY_ID || "";
const R2_SECRET_ACCESS_KEY = process.env.CF_R2_SECRET_ACCESS_KEY || process.env.R2_SECRET_ACCESS_KEY || "";
const R2_ENDPOINT = process.env.CF_R2_ENDPOINT || process.env.R2_ENDPOINT || "";
const R2_PUBLIC_URL = process.env.CF_R2_PUBLIC_URL || process.env.R2_PUBLIC_URL || "";
const R2_ENABLED = !!(R2_BUCKET && R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY);

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    verifyAdmin(req);
    const { id } = await params;

    const formData = await req.formData();

    // Determine listing and folder
    const listing = await prisma.rentHeavenUnit.findUnique({ where: { id } });
    if (!listing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

    const slug = slugify(listing.title || `listing-${listing.id}`);
    const folder = `${slug}-${listing.id}`;
    const uploadDir = path.join(process.cwd(), "public", "listings", folder);
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    // Collect files to remove
    let removes: string[] = [];
    try {
      const removeField = formData.get("remove");
      if (removeField) {
        // Could be JSON string or single value
        const txt = String(removeField);
        try {
          const parsed = JSON.parse(txt);
          if (Array.isArray(parsed)) removes = parsed.map(String);
        } catch (_) {
          removes = [txt];
        }
      }
      // also support multiple entries remove[]
      const removeAll = formData.getAll("remove[]");
      if (removeAll && removeAll.length) {
        removes = removes.concat(removeAll.map(String));
      }
    } catch (e) {
      console.warn('Failed to parse remove list', e);
    }

    // Delete requested files from filesystem and remote if applicable
    for (const r of removes) {
      try {
        // If r is a full URL or starts with /listings/, extract filename
        const filename = r.split('/').pop();
        if (!filename) continue;
        const localPath = path.join(uploadDir, filename);
        if (fs.existsSync(localPath)) {
          fs.unlinkSync(localPath);
        }

        // Try R2/S3 deletion if enabled and r looks like remote
        if (R2_ENABLED) {
          try {
            const endpoint = R2_ENDPOINT || `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
            const s3 = new S3Client({ region: 'auto', endpoint, credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY } });
            const key = `listings/${folder}/${filename}`;
            await s3.send(new DeleteObjectsCommand({ Bucket: R2_BUCKET, Delete: { Objects: [{ Key: key }] } }));
          } catch (e) {
            console.warn('R2 deletion failed for', r, e);
          }
        }
      } catch (e) {
        console.warn('Failed to remove file', r, e);
      }
    }

    // Handle newly uploaded images
    const newFiles: File[] = [];
    for (const entry of formData.entries()) {
      const [key, value] = entry as [string, any];
      if (key === 'images' || key === 'image' || key === 'files') {
        if (value && typeof value === 'object' && typeof value.arrayBuffer === 'function') {
          newFiles.push(value as File);
        }
      }
    }

    let primaryImage: string | null = listing.image || null;
    if (newFiles.length > 0) {
      for (const f of newFiles) {
        const originalName = (f.name as string) || `${Date.now()}.jpg`;
        const safeName = originalName.replace(/[^a-zA-Z0-9.\-]/g, "_");
        const filename = `${Date.now()}-${safeName}`;
        const filepath = path.join(uploadDir, filename);
        const arrayBuffer = await f.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        fs.writeFileSync(filepath, buffer);
        const publicPath = `/listings/${folder}/${filename}`;
        // If first new file, set as primary
        if (!primaryImage) primaryImage = publicPath;
      }
      // If we wrote files and listing.image is a remote URL, convert to local primary
      if (primaryImage && primaryImage.startsWith('http')) {
        // prefer a local saved file as primary if exists
        const files = fs.readdirSync(uploadDir).filter(Boolean);
        if (files.length > 0) primaryImage = `/listings/${folder}/${files[0]}`;
      }
    }

    // Persist primary image path if changed
    try {
      // After adding/removing files, recompute the images list from uploadDir
      let finalImages: string[] = [];
      try {
        if (fs.existsSync(uploadDir)) {
          const files = fs.readdirSync(uploadDir).filter(Boolean);
          finalImages = files.map((f) => `/listings/${folder}/${f}`);
        }
      } catch (e) {
        console.warn('Failed to read uploadDir for images list', e);
      }

      const updateData: any = {};
      if (primaryImage !== listing.image) updateData.image = primaryImage;
      if (finalImages.length > 0) updateData.images = finalImages;

      if (Object.keys(updateData).length > 0) {
        await prisma.rentHeavenUnit.update({ where: { id }, data: updateData });
      }
    } catch (e) {
      console.warn('Failed to update listing.primary image in DB', e);
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('PATCH /api/admin/listings/[id]/images error:', err);
    return NextResponse.json({ error: err?.message || 'Failed to update images' }, { status: 400 });
  }
}
