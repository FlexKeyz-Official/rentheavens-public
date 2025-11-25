// app/api/listings/route.ts
import { NextResponse, NextRequest } from "next/server";
import { S3Client, ListObjectsV2Command } from "@aws-sdk/client-s3";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";

// ✅ Verify user via cookie
function verifyUser(req: NextRequest) {
  // Accept token from cookie (preferred) or Authorization header (fallback)
  const cookieToken = req.cookies.get("rh_token")?.value;
  const header = req.headers.get("authorization") || "";
  const bearerToken = header.startsWith("Bearer ") ? header.replace(/^Bearer\s+/i, "") : undefined;

  const token = cookieToken || bearerToken;
  if (!token) throw new Error("Unauthorized – no token found");

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: string;
      role: string;
    };

    // Verify user has proper role
    if (decoded.role !== 'ADMIN' && decoded.role !== 'LANDLORD') {
      throw new Error("Unauthorized - insufficient permissions");
    }

    return decoded;
  } catch (err) {
    console.error("JWT verification failed:", err);
    throw new Error(err instanceof Error ? err.message : "Invalid or expired token");
  }
}

// Define type for listings (move to types file later if needed)
type RentHeavenUnit = {
  id: string;
  title: string;
  price: number;
  location?: {
    id: string;
    country: string;
    city: string;
    town: string;
  } | null;
  locationId?: string | null;
  categoryId?: string | null;
  image?: string | null;
  status?: string;
  createdAt: Date;
  userId?: string;
  isPopular?: boolean;
};

// ✅ GET: Fetch all listings
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  try {
    // Get query parameters
    const url = new URL(req.url);
    const categoryId = url.searchParams.get("categoryId");

    // Try to get listings from DB, but handle unreachable DB gracefully
    let listings: RentHeavenUnit[] = [];
    try {
      const baseWhere: any = { status: "APPROVED" };
      // Only show listings that are available either by boolean or by positive availabilityCount
      baseWhere.AND = [{ OR: [{ availability: true }, { availabilityCount: { gt: 0 } }] }];
      if (categoryId) baseWhere.categoryId = categoryId;
      listings = await prisma.rentHeavenUnit.findMany({
        where: baseWhere,
        orderBy: { createdAt: "desc" },
        include: { location: true },
      });
    } catch (dbErr: any) {
      // If DB is unreachable, log error but continue with empty array
      console.warn("Failed to query listings from DB:", dbErr?.message || dbErr);
      listings = [];
    }

  // Augment each listing with images array if we have local files stored
  const originFromEnv = process.env.NEXT_PUBLIC_BASE_URL || "";
    // derive origin from request if available
    const reqOrigin = originFromEnv || `${req.headers.get("x-forwarded-proto") || "http"}://${req.headers.get("host") || ""}`;

    // Cloudflare R2 config (optional)
    const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CF_R2_ACCOUNT_ID || "";
    const CLOUDFLARE_ACCESS_KEY_ID = process.env.CLOUDFLARE_ACCESS_KEY_ID || process.env.R2_ACCESS_KEY_ID || "";
    const CLOUDFLARE_SECRET_ACCESS_KEY = process.env.CLOUDFLARE_SECRET_ACCESS_KEY || process.env.R2_SECRET_ACCESS_KEY || "";
    const CLOUDFLARE_BUCKET_NAME = process.env.CLOUDFLARE_BUCKET_NAME || process.env.CF_R2_BUCKET || "";
    const CLOUDFLARE_BUCKET_URL = process.env.CLOUDFLARE_BUCKET_URL || process.env.CF_R2_PUBLIC_URL || "";
    const R2_ENABLED = !!(CLOUDFLARE_BUCKET_NAME && CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_ACCESS_KEY_ID && CLOUDFLARE_SECRET_ACCESS_KEY);

    const augmented = await Promise.all(
      listings.map(async (l) => {
        try {
          const slug = (l.title || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
          const folder = `${slug}-${l.id}`;
          const dir = path.join(process.cwd(), "public/listings", folder);

          // 1) If local filesystem images exist (dev), use them
          if (fs.existsSync(dir)) {
            const files = fs.readdirSync(dir).filter(Boolean);
            const images = files.map((f) => {
              const rel = `/listings/${folder}/${f}`;
              return rel.startsWith("http") ? rel : `${reqOrigin}${rel}`;
            });
            const primary = (l as any).image || images[0] || "/placeholder.jpg";
            const primaryUrl = primary.startsWith("http") ? primary : `${reqOrigin}${primary}`;
            return { ...l, images, image: primaryUrl };
          }

          // 2) If R2 is enabled and listing.image looks like a public URL, try listing objects in the R2 prefix
          if (R2_ENABLED && (l as any).image && typeof (l as any).image === "string" && (l as any).image.startsWith("http")) {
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
                const images = contents
                  .filter((c) => c.Key)
                  .map((c) => `${publicBase}/${c.Key}`);
                const primary = (l as any).image || images[0] || "/placeholder.jpg";
                const primaryUrl = primary.startsWith("http") ? primary : `${reqOrigin}${primary}`;
                return { ...l, images, image: primaryUrl };
              }
            } catch (r2Err) {
              console.warn("R2 listing failed, falling back to primary only:", r2Err);
            }
          }
        } catch (e) {
          // ignore filesystem errors and return listing as-is
          console.error("Error reading listing images:", e);
        }

        // Build images array: prefer filesystem/R2 discovered images. If none, fall back to DB `images` array.
        let finalImages: string[] = [];
        // if primary is present on record, normalize
        const primary = (l as any).image || "/placeholder.jpg";
        const primaryUrl = primary && String(primary).startsWith("http") ? String(primary) : `${reqOrigin}${primary}`;

        // If we have primary that is a full URL, include it in images unless filesystem/R2 provided others
        if (primary && String(primary).startsWith("http")) finalImages.push(primaryUrl);

        // If the record includes a DB-stored images array, use those as fallback (normalize to absolute URLs)
        if ((!finalImages || finalImages.length === 0) && Array.isArray((l as any).images) && (l as any).images.length > 0) {
          finalImages = (l as any).images.map((src: string) => (src.startsWith('http') ? src : `${reqOrigin}${src}`));
        }

        // Ensure at least primary exists
        if (finalImages.length === 0) finalImages = [primaryUrl];

        return { ...l, images: finalImages, image: finalImages[0] };
      })
    );

    // Ensure frontend receives a simple string for `location` (many client components expect a string)
    const formatted = augmented.map((l: any) => {
      let locStr = "Unknown";
      if (typeof l.location === "string") locStr = l.location;
      else if (l.location && typeof l.location === "object") {
        locStr = `${l.location.country}, ${l.location.city}, ${l.location.town}`;
      } else if (l.locationId) locStr = l.locationId;
      return { ...l, location: locStr };
    });

    return NextResponse.json({ listings: formatted });
  } catch (err) {
    console.error("❌ FETCH LISTINGS ERROR:", err);
    return NextResponse.json(
      { error: "Failed to fetch listings" },
      { status: 500 }
    );
  }
}

// ✅ POST: Create a new listing (auth required)
export async function POST(req: NextRequest) {
  try {
    const user = verifyUser(req);
  const body = await req.json();
  const title = body.title;
  const price = body.price;
  const location = body.location;
  const mapUrl = body.mapUrl || null;
  const image = body.image;
  const pricePeriod = body.pricePeriod || "PER_MONTH";
  const availability = body.availability === undefined ? true : !!body.availability;

    if (!title || !price || !location) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Validate price
    const numericPrice = parseFloat(price);
    if (isNaN(numericPrice) || numericPrice <= 0) {
      return NextResponse.json(
        { error: "Invalid price value" },
        { status: 400 }
      );
    }

    // Resolve or create Location, then create listing with locationId
    let resolvedLocationId: string | null = null;
    const locVal = (location || "").toString().trim();
    const uuidRegex = /^[0-9a-fA-F-]{36}$/;
    if (uuidRegex.test(locVal)) {
      resolvedLocationId = locVal;
    } else if (locVal.includes(",")) {
      const [country, city, town] = locVal.split(",").map((s: string) => s.trim());
      const existing = await prisma.location.findFirst({ where: { country, city, town } });
      if (existing) resolvedLocationId = existing.id;
      else {
        const created = await prisma.location.create({ data: { country, city, town } });
        resolvedLocationId = created.id;
      }
    } else if (locVal) {
      const existing = await prisma.location.findFirst({ where: { country: locVal, city: "", town: "" } });
      if (existing) resolvedLocationId = existing.id;
      else {
        const created = await prisma.location.create({ data: { country: locVal, city: "", town: "" } });
        resolvedLocationId = created.id;
      }
    }

    const listing = await (prisma as any).rentHeavenUnit.create({
      data: {
        title: title.trim(),
        price: numericPrice,
        pricePeriod: pricePeriod,
        availability,
        mapUrl: mapUrl || null,
        locationId: resolvedLocationId,
        image: image?.trim() || null,
        userId: user.id,
        status: user.role === 'ADMIN' ? 'APPROVED' : 'PENDING',
      },
    });

    console.log("✅ Listing created successfully:", listing.id);
    return NextResponse.json({ listing }, { status: 201 });
  } catch (err: any) {
    console.error("❌ CREATE LISTING ERROR:", err);

    // Handle different types of errors
    if (err.message?.includes("Unauthorized")) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    
    if (err.code === "P2002") {
      return NextResponse.json(
        { error: "A listing with this title already exists" },
        { status: 400 }
      );
    }

    if (err.code === "P2003") {
      return NextResponse.json(
        { error: "Invalid user ID or reference" },
        { status: 400 }
      );
    }

    // Log detailed error for debugging
    console.error("Detailed error:", {
      message: err.message,
      code: err.code,
      meta: err.meta,
    });

    return NextResponse.json(
      { error: "Failed to create listing. Please try again." },
      { status: 500 }
    );
  }
}
