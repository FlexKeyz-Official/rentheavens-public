import { NextResponse, type NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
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
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = (params as any) && typeof (params as any).then === "function" ? await (params as any) : params;
    const { id } = resolvedParams as { id: string };
    
    // Get the listing with owner and location info
    let listing = await prisma.rentHeavenUnit.findUnique({
      where: { id },
      include: {
        owner: { select: { email: true } },
        location: true,
      },
    });

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    // If the unit has a categoryId relationship field, load the category separately
    if ((listing as any).categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: (listing as any).categoryId },
        select: { id: true, name: true }
      });
      // attach category to the listing object for the response
      listing = { ...listing, category: category ?? undefined } as any;
    }

  // Augment with images from filesystem
    try {
      const slug = slugify(listing!.title);
      const folder = `${slug}-${listing!.id}`;
      const dir = path.join(process.cwd(), "public/listings", folder);
      
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir).filter(Boolean);
        const images = files.map((f) => `/listings/${folder}/${f}`);
          // Format location into a simple string for clients
          const locObj = (listing as any).location;
          const locStr = locObj ? `${locObj.country}, ${locObj.city}, ${locObj.town}` : (listing!.locationId ?? "Unknown");
          return NextResponse.json({
            listing: {
              ...listing,
              images,
              image: listing!.image || images[0],
              location: locStr,
            },
          });
      }

      // If no local files, try Cloudflare R2 (S3-compatible) if configured
      const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CF_R2_ACCOUNT_ID || "";
      const CLOUDFLARE_ACCESS_KEY_ID = process.env.CLOUDFLARE_ACCESS_KEY_ID || process.env.R2_ACCESS_KEY_ID || "";
      const CLOUDFLARE_SECRET_ACCESS_KEY = process.env.CLOUDFLARE_SECRET_ACCESS_KEY || process.env.R2_SECRET_ACCESS_KEY || "";
      const CLOUDFLARE_BUCKET_NAME = process.env.CLOUDFLARE_BUCKET_NAME || process.env.CF_R2_BUCKET || "";
      const CLOUDFLARE_BUCKET_URL = process.env.CLOUDFLARE_BUCKET_URL || process.env.CF_R2_PUBLIC_URL || "";
      const R2_ENABLED = !!(CLOUDFLARE_BUCKET_NAME && CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_ACCESS_KEY_ID && CLOUDFLARE_SECRET_ACCESS_KEY);

      if (R2_ENABLED && listing!.image && typeof listing!.image === "string" && listing!.image.startsWith("http")) {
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
          const cmd = new ListObjectsV2Command({ Bucket: CLOUDFLARE_BUCKET_NAME, Prefix: prefix });
          const resp = await s3.send(cmd);
          const contents = resp.Contents || [];
          if (contents.length > 0) {
            const publicBase = CLOUDFLARE_BUCKET_URL || `https://${CLOUDFLARE_BUCKET_NAME}.${CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`;
            const images = contents.filter((c) => c.Key).map((c) => `${publicBase}/${c.Key}`);
            const primary = listing!.image || images[0] || "/placeholder.jpg";
            const primaryUrl = primary.startsWith("http") ? primary : primary;
            const locObj = (listing as any).location;
            const locStr = locObj ? `${locObj.country}, ${locObj.city}, ${locObj.town}` : (listing!.locationId ?? "Unknown");
            return NextResponse.json({ listing: { ...listing, images, image: primaryUrl, location: locStr } });
          }
        } catch (r2Err) {
          console.warn("R2 listing failed, falling back to primary only:", r2Err);
        }
      }
    } catch (e) {
      console.warn("Failed to read listing images:", e);
    }
    // Return listing without images if no filesystem images found
    // Also format location to a string for clients
    const locObj = (listing as any).location;
    const locStr = locObj ? `${locObj.country}, ${locObj.city}, ${locObj.town}` : (listing?.locationId ?? "Unknown");
    return NextResponse.json({ listing: { ...listing, location: locStr } });

  } catch (err) {
    console.error("[GET] /api/listings/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to fetch listing" },
      { status: 500 }
    );
  }
}

// ---------------------------
// Verify ADMIN Middleware
// ---------------------------
function verifyAdmin(req: NextRequest) {
  // Support token from either the httpOnly cookie (preferred) or an
  // Authorization: Bearer <token> header (fallback) so client-side tools
  // that can't send cookies can still authenticate.
  const cookieToken = req.cookies.get("rh_token")?.value;
  const header = req.headers.get("authorization") || "";
  // Helpful debug: report whether we saw a cookie or header. We avoid
  // logging token values to keep secrets out of logs.
  try {
    // Only log in dev to avoid noise in production
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[verifyAdmin] cookie present=${!!cookieToken} headerPresent=${!!header}`
      );
    }
  } catch (e) {
    /* ignore logging failures */
  }
  const bearerToken = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/i, "") : undefined;

  const token = cookieToken || bearerToken;
  if (!token) throw new Error("Unauthorized: Missing token");

  const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { role?: string };
  if (decoded.role !== "ADMIN") throw new Error("Forbidden: Admins only");

  return decoded;
}

// ---------------------------
// PATCH: Approve / Reject / Pending
// ---------------------------
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    verifyAdmin(req);
    // In some Next versions `params` may be a Promise - await to be safe
    const resolvedParams = (params as any) && typeof (params as any).then === "function" ? await (params as any) : params;
    const { id } = resolvedParams as { id: string };
    const { status } = await req.json();

    // Validate enum
    const validStatuses = ["PENDING", "APPROVED", "REJECTED"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: "Invalid status value. Must be PENDING, APPROVED, or REJECTED." },
        { status: 400 }
      );
    }

    const updatedListing = await prisma.rentHeavenUnit.update({
      where: { id },
      data: { status }, // enum field automatically enforced by Prisma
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
    const resolvedParams = (params as any) && typeof (params as any).then === "function" ? await (params as any) : params;
    const { id } = resolvedParams as { id: string };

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
