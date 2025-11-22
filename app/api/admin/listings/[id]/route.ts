import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";
import { S3Client, ListObjectsV2Command, DeleteObjectsCommand } from "@aws-sdk/client-s3";

export const runtime = "nodejs";

const S3_BUCKET = process.env.AWS_S3_BUCKET || process.env.S3_BUCKET || "";
const S3_REGION = process.env.AWS_REGION || process.env.S3_REGION || "";
const S3_KEY = process.env.AWS_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY_ID || "";
const S3_SECRET = process.env.AWS_SECRET_ACCESS_KEY || process.env.S3_SECRET_ACCESS_KEY || "";
const S3_ENABLED = !!(S3_BUCKET && S3_REGION && S3_KEY && S3_SECRET);
// Cloudflare R2 configuration
const R2_BUCKET = process.env.CF_R2_BUCKET || process.env.R2_BUCKET || "";
const R2_ACCOUNT_ID = process.env.CF_R2_ACCOUNT_ID || process.env.R2_ACCOUNT_ID || "";
const R2_ACCESS_KEY_ID = process.env.CF_R2_ACCESS_KEY_ID || process.env.R2_ACCESS_KEY_ID || process.env.CLOUDFLARE_ACCESS_KEY_ID || process.env.CLOUDFLARE_ACCESS_KEY_ID || "";
const R2_SECRET_ACCESS_KEY = process.env.CF_R2_SECRET_ACCESS_KEY || process.env.R2_SECRET_ACCESS_KEY || process.env.CLOUDFLARE_SECRET_ACCESS_KEY || process.env.CLOUDFLARE_SECRET_ACCESS_KEY || "";
const R2_ENDPOINT = process.env.CF_R2_ENDPOINT || process.env.R2_ENDPOINT || "";
const R2_PUBLIC_URL = process.env.CF_R2_PUBLIC_URL || process.env.R2_PUBLIC_URL || process.env.CLOUDFLARE_BUCKET_URL || process.env.CLOUDFLARE_BUCKET_URL || "";
const R2_ENABLED = !!(R2_BUCKET && R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY);

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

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

    // Support mapUrl (embed), availability and pricePeriod updates
    if (typeof updates.mapUrl === 'string') {
      validUpdates.mapUrl = updates.mapUrl.trim() || null;
    }
    if (typeof updates.availability === 'boolean') {
      validUpdates.availability = updates.availability;
    }
    if (updates.pricePeriod && typeof updates.pricePeriod === 'string') {
      // Validate against known enum values
      const allowed = ['PER_MONTH', 'ANNUALLY', 'WEEKLY', 'DAILY'];
      if (allowed.includes(updates.pricePeriod)) {
        validUpdates.pricePeriod = updates.pricePeriod;
      }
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
      // Prisma expects relation updates via the relation field
      validUpdates.category = { connect: { id: updates.categoryId } };
    }

    // Landlord assignment (optional)
    if (updates.userId && typeof updates.userId === "string") {
      // Verify the new owner is a landlord
      const newOwner = await prisma.user.findUnique({
        where: { id: updates.userId },
      });
      if (!newOwner || newOwner.role !== "LANDLORD") {
        return NextResponse.json(
          { error: "Selected user is not a landlord" },
          { status: 400 }
        );
      }
      validUpdates.owner = { connect: { id: updates.userId } };
    }

    if (Object.keys(validUpdates).length === 0) {
      return NextResponse.json({ error: "No valid updates provided" }, { status: 400 });
    }

    console.info(`PATCH /api/admin/listings/${id} - applying updates`, { updates: validUpdates });
    const updated = await prisma.rentHeavenUnit.update({
      where: { id },
      data: validUpdates,
      include: { owner: { select: { id: true, email: true } } },
    });
    console.info(`PATCH /api/admin/listings/${id} - update result`, { updated });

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

    // Fetch listing to determine files/folder to remove
    const listing = await prisma.rentHeavenUnit.findUnique({ where: { id } });
    if (!listing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

    // Try to derive the upload folder name. Prefer using the stored `image` path (safer if title changed after upload).
    let folderName = "";
    if (listing.image && typeof listing.image === "string") {
      const img = listing.image;
      // local path format: /listings/<folder>/<filename>
      const localMatch = img.match(/^\/listings\/([^/]+)\//);
      if (localMatch && localMatch[1]) {
        folderName = localMatch[1];
      } else {
        // S3 public url pattern: https://<bucket>.s3.<region>.amazonaws.com/listings/<folder>/file
        const s3Match = img.match(/listings\/([^/]+)\//);
        if (s3Match && s3Match[1]) {
          folderName = s3Match[1];
        }
      }
    }

    // Fallback: construct folder by slugifying title
    if (!folderName) {
      const slug = slugify(listing.title || `listing-${listing.id}`) || `listing-${listing.id}`;
      folderName = `${slug}-${listing.id}`;
    }

    const uploadDir = path.join(process.cwd(), "public", "listings", folderName);

    // Delete local files if present
    try {
      if (fs.existsSync(uploadDir)) {
        fs.rmSync(uploadDir, { recursive: true, force: true });
        console.log(`Removed local upload folder: ${uploadDir}`);
      }
    } catch (fsErr) {
      console.error("Failed to remove local upload folder:", fsErr);
      // proceed — don't fail deletion solely because filesystem removal failed
    }

    // If S3 is configured, attempt to remove objects under listings/<folderName>/
    // Attempt to clean up remote storage: prefer R2 (Cloudflare), then S3
    if (R2_ENABLED) {
      try {
        const endpoint = R2_ENDPOINT || `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
        const s3 = new S3Client({ region: S3_REGION || 'auto', endpoint, credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY } });
        const prefix = `listings/${folderName}/`;
        const listed = await s3.send(new ListObjectsV2Command({ Bucket: R2_BUCKET, Prefix: prefix }));
        if (listed && listed.Contents && listed.Contents.length > 0) {
          const toDelete = listed.Contents.map((o: any) => ({ Key: o.Key }));
          await s3.send(new DeleteObjectsCommand({ Bucket: R2_BUCKET, Delete: { Objects: toDelete } }));
          console.log(`Removed ${toDelete.length} R2 objects with prefix ${prefix}`);
        }
      } catch (r2Err) {
        console.error("R2 cleanup failed (continuing):", r2Err);
      }
    } else if (S3_ENABLED) {
      try {
        const s3 = new S3Client({ region: S3_REGION, credentials: { accessKeyId: S3_KEY, secretAccessKey: S3_SECRET } });
        const prefix = `listings/${folderName}/`;
        const listed = await s3.send(new ListObjectsV2Command({ Bucket: S3_BUCKET, Prefix: prefix }));
        if (listed && listed.Contents && listed.Contents.length > 0) {
          const toDelete = listed.Contents.map((o: any) => ({ Key: o.Key }));
          await s3.send(new DeleteObjectsCommand({ Bucket: S3_BUCKET, Delete: { Objects: toDelete } }));
          console.log(`Removed ${toDelete.length} S3 objects with prefix ${prefix}`);
        }
      } catch (s3Err) {
        console.error("S3 cleanup failed (continuing):", s3Err);
      }
    }

    // Finally delete DB record
    await prisma.rentHeavenUnit.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE ERROR:", err);
    return NextResponse.json({ error: err.message || "Failed to delete" }, { status: 400 });
  }
}
