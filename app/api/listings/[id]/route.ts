import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { deletePrefixFromR2 } from "@/lib/r2";
import path from "path";
import fs from "fs";
import { S3Client, ListObjectsV2Command } from "@aws-sdk/client-s3";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// ---------------------------
// GET: Fetch listing details
// ---------------------------
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = (params as any)?.then ? await (params as any) : params;
    const { id } = resolvedParams as { id: string };

    // Fetch listing with owner, location, and category
    const listing = await prisma.rentHeavenUnit.findUnique({
      where: { id },
      include: {
        owner: { select: { email: true, firstName: true, lastName: true } },
        location: true,
        category: { select: { id: true, name: true } },
      },
    });

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    // Handle images
    let images: string[] = [];
    try {
      const slug = slugify(listing.title);
      const folder = `${slug}-${listing.id}`;
      const dir = path.join(process.cwd(), "public/listings", folder);

      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir).filter(Boolean);
        images = files.map((f) => `/listings/${folder}/${f}`);
      } else {
        // Fallback to Cloudflare R2 if configured
        const CLOUDFLARE_ACCOUNT_ID =
          process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CF_R2_ACCOUNT_ID || "";
        const CLOUDFLARE_ACCESS_KEY_ID =
          process.env.CLOUDFLARE_ACCESS_KEY_ID || process.env.R2_ACCESS_KEY_ID || "";
        const CLOUDFLARE_SECRET_ACCESS_KEY =
          process.env.CLOUDFLARE_SECRET_ACCESS_KEY || process.env.R2_SECRET_ACCESS_KEY || "";
        const CLOUDFLARE_BUCKET_NAME =
          process.env.CLOUDFLARE_BUCKET_NAME || process.env.CF_R2_BUCKET || "";
        const CLOUDFLARE_BUCKET_URL =
          process.env.CLOUDFLARE_BUCKET_URL || process.env.CF_R2_PUBLIC_URL || "";
        const R2_ENABLED = !!(
          CLOUDFLARE_BUCKET_NAME &&
          CLOUDFLARE_ACCOUNT_ID &&
          CLOUDFLARE_ACCESS_KEY_ID &&
          CLOUDFLARE_SECRET_ACCESS_KEY
        );

        if (R2_ENABLED) {
          try {
            const endpoint = `https://${CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`;
            const s3 = new S3Client({
              region: "auto",
              endpoint,
              credentials: {
                accessKeyId: CLOUDFLARE_ACCESS_KEY_ID,
                secretAccessKey: CLOUDFLARE_SECRET_ACCESS_KEY,
              },
            });
            const prefix = `listings/${folder}/`;
            const cmd = new ListObjectsV2Command({
              Bucket: CLOUDFLARE_BUCKET_NAME,
              Prefix: prefix,
            });
            const resp = await s3.send(cmd);
            images = (resp.Contents || [])
              .filter((c) => c.Key)
              .map((c) => `${CLOUDFLARE_BUCKET_URL}/${c.Key}`);
          } catch (r2Err) {
            console.warn("R2 listing failed, falling back to primary only:", r2Err);
          }
        }
      }
    } catch (imgErr) {
      console.warn("Failed to read listing images:", imgErr);
    }

    // Fallback: if filesystem/R2 produced no images, but the DB has images array, use it
    if ((!images || images.length === 0) && Array.isArray(listing.images) && listing.images.length > 0) {
      images = listing.images as string[];
    }

    const locationStr = listing.location
      ? `${listing.location.country}, ${listing.location.city}, ${listing.location.town}`
      : listing.locationId ?? "Unknown";

    const primaryImage = listing.image || images[0] || "/placeholder.jpg";

    return NextResponse.json({
      listing: {
        id: listing.id,
        title: listing.title,
        price: listing.price,
        pricePeriod: listing.pricePeriod,
        availability: listing.availability,
        mapUrl: listing.mapUrl,
        isPopular: listing.isPopular,
        status: listing.status,
        createdAt: listing.createdAt,
        images,
        image: primaryImage,
        location: locationStr,
        // include admin-editable descriptive fields so public page can render them
        description: listing.description ?? null,
        amenities: listing.amenities ?? [],
        workingDays: listing.workingDays ?? null,
        workingHours: listing.workingHours ?? null,
        owner: listing.owner
          ? {
              email: listing.owner.email,
              firstName: listing.owner.firstName,
              lastName: listing.owner.lastName,
            }
          : null,
        category: listing.category
          ? { id: listing.category.id, name: listing.category.name }
          : null,
      },
    });
  } catch (err) {
    console.error("[GET] /api/listings/[id] error:", err);
    return NextResponse.json({ error: "Failed to fetch listing" }, { status: 500 });
  }
}

// ---------------------------
// Verify ADMIN Middleware
// ---------------------------
function verifyAdmin(req: NextRequest) {
  const cookieToken = req.cookies.get("rh_token")?.value;
  const header = req.headers.get("authorization") || "";
  const bearerToken = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/i, "") : undefined;
  const token = cookieToken || bearerToken;

  if (!token) throw new Error("Unauthorized: Missing token");
  const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { role?: string };
  if (decoded.role !== "ADMIN") throw new Error("Forbidden: Admins only");
  return decoded;
}

// ---------------------------
// PATCH: Update listing fields
// ---------------------------
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    verifyAdmin(req);
    const resolvedParams = (params as any)?.then ? await (params as any) : params;
    const { id } = resolvedParams as { id: string };
    const body = await req.json();

    const allowedFields = [
      "title",
      "price",
      "pricePeriod",
      "availability",
      "mapUrl",
      "categoryId",
      "isPopular",
      "status",
    ];

    // Filter only allowed fields for update
    const updateData: any = {};
    for (const key of allowedFields) {
      if (key in body) updateData[key] = body[key];
    }

    // Validate status if provided
    if (updateData.status) {
      const validStatuses = ["PENDING", "APPROVED", "REJECTED"];
      if (!validStatuses.includes(updateData.status)) {
        return NextResponse.json(
          { error: "Invalid status value. Must be PENDING, APPROVED, or REJECTED." },
          { status: 400 }
        );
      }
    }

    const updatedListing = await prisma.rentHeavenUnit.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, updatedListing });
  } catch (err: any) {
    console.error("❌ PATCH ERROR:", err);
    return NextResponse.json(
      { error: err.message || "Failed to update listing" },
      { status: 400 }
    );
  }
}

// ---------------------------
// DELETE: Remove a listing
// ---------------------------
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    verifyAdmin(req);
    const resolvedParams = (params as any)?.then ? await (params as any) : params;
    const { id } = resolvedParams as { id: string };

    const listing = await prisma.rentHeavenUnit.findUnique({ where: { id } });
    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    try {
      const slug = slugify(listing.title || "listing");
      const folder = `${slug}-${listing.id}`;
      const prefix = `listings/${folder}/`;
      await deletePrefixFromR2(prefix);
    } catch (r2Err) {
      console.warn("R2 deletion warning for listing", id, r2Err);
    }

    await prisma.rentHeavenUnit.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("❌ DELETE ERROR:", err);
    return NextResponse.json(
      { error: err.message || "Failed to delete listing" },
      { status: 400 }
    );
  }
}
