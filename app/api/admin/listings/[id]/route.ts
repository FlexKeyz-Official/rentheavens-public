import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";
import { S3Client, ListObjectsV2Command, DeleteObjectsCommand } from "@aws-sdk/client-s3";

export const runtime = "nodejs";

// GET: Admin fetch listing (detailed) including owner id and admin-editable fields
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    verifyAdmin(req);
    const { id } = await params;
    const listing = await prisma.rentHeavenUnit.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, email: true, role: true, firstName: true, lastName: true } },
        location: true,
        category: true,
      },
    });
    if (!listing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const loc = listing.location
      ? `${listing.location.country}, ${listing.location.city}, ${listing.location.town}`
      : listing.locationId ?? 'Unknown';

    // Try to read images from filesystem as public route does; fallback to DB images
    let images: string[] = [];
    try {
      const slug = slugify(listing.title);
      const folder = `${slug}-${listing.id}`;
      const dir = path.join(process.cwd(), "public/listings", folder);
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir).filter(Boolean);
        images = files.map((f) => `/listings/${folder}/${f}`);
      }
    } catch (e) {
      // ignore
    }
    if ((!images || images.length === 0) && Array.isArray((listing as any).images) && (listing as any).images.length > 0) {
      images = (listing as any).images as string[];
    }

    return NextResponse.json({ listing: {
      id: listing.id,
      title: listing.title,
      price: listing.price,
      pricePeriod: listing.pricePeriod,
      availability: listing.availability,
      availabilityCount: (listing as any).availabilityCount ?? 1,
      mapUrl: listing.mapUrl,
      status: listing.status,
      description: listing.description,
      amenities: listing.amenities,
      workingDays: listing.workingDays,
      workingHours: listing.workingHours,
      image: listing.image,
      images,
      location: loc,
      owner: listing.owner ? { id: listing.owner.id, email: listing.owner.email, role: listing.owner.role } : null,
      category: listing.category ? { id: listing.category.id, name: listing.category.name } : null,
    } });
  } catch (err: any) {
    console.error('GET admin listing error', err);
    return NextResponse.json({ error: err.message || 'Failed' }, { status: 500 });
  }
}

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

    // Amenities update (optional) - accept array or comma-separated string
    if (updates.amenities) {
      if (Array.isArray(updates.amenities)) {
        validUpdates.amenities = updates.amenities.map((a: any) => String(a).trim()).filter(Boolean);
      } else if (typeof updates.amenities === 'string') {
        validUpdates.amenities = updates.amenities.split(',').map((s: string) => s.trim()).filter(Boolean);
      }
    }

    // Description update
    if (typeof updates.description === 'string') {
      validUpdates.description = updates.description.trim() || null;
    }

    // Landlord assignment (optional)
    if (updates.userId && typeof updates.userId === "string") {
      // Verify the new owner is a landlord
      const newOwner = await prisma.user.findUnique({
        where: { id: updates.userId },
      });
      if (!newOwner || (newOwner.role !== "LANDLORD" && newOwner.role !== "ADMIN")) {
        return NextResponse.json(
          { error: "Selected user is not a landlord" },
          { status: 400 }
        );
      }
      validUpdates.owner = { connect: { id: updates.userId } };
    }

    // Numeric availability count (optional)
    if (typeof updates.availabilityCount === 'number') {
      validUpdates.availabilityCount = updates.availabilityCount;
      // keep boolean availability in sync
      validUpdates.availability = updates.availabilityCount > 0;
    }

    // Working days/hours (optional)
    if (updates.workingDays && typeof updates.workingDays === 'string') {
      validUpdates.workingDays = updates.workingDays.trim() || null;
    }
    if (updates.workingHours && typeof updates.workingHours === 'string') {
      validUpdates.workingHours = updates.workingHours.trim() || null;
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

    // Delete DB records in a safe, ordered transaction to avoid FK constraint errors.
    try {
      await prisma.$transaction(async (tx: typeof prisma) => {
        // Chats & Messages
        const chats = await tx.chat.findMany({ where: { listingId: id }, select: { id: true } });
        const chatIds = chats.map((c: { id: string }) => c.id);
        if (chatIds.length > 0) {
          await tx.message.deleteMany({ where: { chatId: { in: chatIds } } });
          await tx.chat.deleteMany({ where: { id: { in: chatIds } } });
        }

        // Reservations and dependent records: first find reservations for this listing
        const reservations = await tx.reservation.findMany({ where: { listingId: id }, select: { id: true } });
        const reservationIds = reservations.map((r: { id: string }) => r.id);
        if (reservationIds.length > 0) {
          // Delete Commission records that reference these reservations first
          await tx.commission.deleteMany({ where: { reservationId: { in: reservationIds } } });

          // Then delete payments for those reservations
          await tx.payment.deleteMany({ where: { reservationId: { in: reservationIds } } });

          // Now it's safe to delete the reservations themselves
          await tx.reservation.deleteMany({ where: { id: { in: reservationIds } } });
        }

        // Favorites & Applications referencing the unit
        await tx.favorite.deleteMany({ where: { unitId: id } });
        await tx.application.deleteMany({ where: { unitId: id } });

        // Finally delete the listing record itself
        await tx.rentHeavenUnit.delete({ where: { id } });
      });
    } catch (cleanupErr) {
      console.error('DB transactional cleanup failed:', cleanupErr);
      return NextResponse.json({ error: 'Failed to delete listing due to dependent records. See server logs.' }, { status: 400 });
    }

    // After DB deletion succeeded, attempt to remove local files if present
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

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE ERROR:", err);
    return NextResponse.json({ error: err.message || "Failed to delete" }, { status: 400 });
  }
}
