// app/api/listings/route.ts
import { NextResponse, NextRequest } from "next/server";
import { S3Client, ListObjectsV2Command } from "@aws-sdk/client-s3";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";

// ✅ Verify user via cookie
function verifyUser(req: NextRequest) {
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

    if (decoded.role !== 'ADMIN' && decoded.role !== 'LANDLORD') {
      throw new Error("Unauthorized - insufficient permissions");
    }

    return decoded;
  } catch (err) {
    console.error("JWT verification failed:", err);
    throw new Error(err instanceof Error ? err.message : "Invalid or expired token");
  }
}

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const categoryId = url.searchParams.get("categoryId");

    const where: any = {
      status: "APPROVED",
      OR: [{ availability: true }, { availabilityCount: { gt: 0 } }],
    };
    if (categoryId) where.categoryId = categoryId;

    let listings = await prisma.rentHeavenUnit.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { location: true, category: true },
    });

    const originFromEnv = process.env.NEXT_PUBLIC_BASE_URL || "";
    const reqOrigin = originFromEnv || `${req.headers.get("x-forwarded-proto") || "http"}://${req.headers.get("host") || ""}`;

    const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID || "";
    const CLOUDFLARE_ACCESS_KEY_ID = process.env.CLOUDFLARE_ACCESS_KEY_ID || "";
    const CLOUDFLARE_SECRET_ACCESS_KEY = process.env.CLOUDFLARE_SECRET_ACCESS_KEY || "";
    const CLOUDFLARE_BUCKET_NAME = process.env.CLOUDFLARE_BUCKET_NAME || "";
    const CLOUDFLARE_BUCKET_URL = process.env.CLOUDFLARE_BUCKET_URL || "";
    const R2_ENABLED = !!(CLOUDFLARE_BUCKET_NAME && CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_ACCESS_KEY_ID && CLOUDFLARE_SECRET_ACCESS_KEY);

    const augmented = await Promise.all(
      listings.map(async (l: any) => {
        try {
          const slug = (l.title || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
          const folder = `${slug}-${l.id}`;
          const dir = path.join(process.cwd(), "public/listings", folder);

          if (fs.existsSync(dir)) {
            const files = fs.readdirSync(dir).filter(Boolean);
            const images = files.map((f) => {
              const rel = `/listings/${folder}/${f}`;
              return rel.startsWith("http") ? rel : `${reqOrigin}${rel}`;
            });
            const primary = l.image || images[0] || "/placeholder.jpg";
            const primaryUrl = primary.startsWith("http") ? primary : `${reqOrigin}${primary}`;
            return { ...l, images, image: primaryUrl };
          }

          if (R2_ENABLED && l.image && l.image.startsWith("http")) {
            try {
              const endpoint = `https://${CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`;
              const s3 = new S3Client({ region: "auto", endpoint, credentials: { accessKeyId: CLOUDFLARE_ACCESS_KEY_ID, secretAccessKey: CLOUDFLARE_SECRET_ACCESS_KEY } });
              const prefix = `listings/${folder}/`;
              const cmd = new ListObjectsV2Command({ Bucket: CLOUDFLARE_BUCKET_NAME, Prefix: prefix });
              const resp = await s3.send(cmd);
              const contents = resp.Contents || [];
              if (contents.length > 0) {
                const publicBase = CLOUDFLARE_BUCKET_URL || `https://${CLOUDFLARE_BUCKET_NAME}.${CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`;
                const images = contents.filter((c) => c.Key).map((c) => `${publicBase}/${c.Key}`);
                const primary = l.image || images[0] || "/placeholder.jpg";
                const primaryUrl = primary.startsWith("http") ? primary : `${reqOrigin}${primary}`;
                return { ...l, images, image: primaryUrl };
              }
            } catch (r2Err) {
              console.warn("R2 listing failed:", r2Err);
            }
          }
        } catch (e) {
          console.error("Error reading listing images:", e);
        }

        let finalImages: string[] = [];
        const primary = l.image || "/placeholder.jpg";
        const primaryUrl = primary.startsWith("http") ? primary : `${reqOrigin}${primary}`;
        if (primary.startsWith("http")) finalImages.push(primaryUrl);
        if (finalImages.length === 0 && Array.isArray(l.images) && l.images.length > 0) {
          finalImages = l.images.map((src: string) => (src.startsWith("http") ? src : `${reqOrigin}${src}`));
        }
        if (finalImages.length === 0) finalImages = [primaryUrl];

        return { ...l, images: finalImages, image: finalImages[0] };
      })
    );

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
    console.error("FETCH LISTINGS ERROR:", err);
    return NextResponse.json({ error: "Failed to fetch listings" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = verifyUser(req);
    const body = await req.json();
    const { title, price, location, mapUrl, image, pricePeriod = "PER_MONTH", availability = true } = body;

    if (!title || !price || !location) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const numericPrice = parseFloat(price);
    if (isNaN(numericPrice) || numericPrice <= 0) {
      return NextResponse.json({ error: "Invalid price value" }, { status: 400 });
    }

    let resolvedLocationId: string | null = null;
    const locVal = (location || "").toString().trim();
    const uuidRegex = /^[0-9a-fA-F-]{36}$/;

    if (uuidRegex.test(locVal) || locVal.startsWith("loc_")) {
      resolvedLocationId = locVal;
    } else if (locVal.includes(",")) {
      const [country, city, town] = locVal.split(",").map((s: string) => s.trim());
      const existing = await prisma.location.findFirst({ where: { country, city, town } });
      if (existing) {
        resolvedLocationId = existing.id;
      } else {
        const created = await prisma.location.create({ data: { country, city, town } });
        resolvedLocationId = created.id;
      }
    } else if (locVal) {
      const existing = await prisma.location.findFirst({ where: { country: locVal, city: "", town: "" } });
      if (existing) {
        resolvedLocationId = existing.id;
      } else {
        const created = await prisma.location.create({ data: { country: locVal, city: "", town: "" } });
        resolvedLocationId = created.id;
      }
    }

    const listing = await prisma.rentHeavenUnit.create({
      data: {
        title: title.trim(),
        price: numericPrice,
        pricePeriod,
        availability: !!availability,
        mapUrl: mapUrl || null,
        locationId: resolvedLocationId,
        image: image?.trim() || null,
        userId: user.id,
        status: user.role === "ADMIN" ? "APPROVED" : "PENDING",
        amenities: [],
        images: [],
        isPopular: false,
        availabilityCount: 1,
      },
    });

    console.log("Listing created successfully:", listing.id);
    return NextResponse.json({ listing }, { status: 201 });
  } catch (err: any) {
    console.error("CREATE LISTING ERROR:", err);
    if (err.message?.includes("Unauthorized")) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err.code === "P2002") {
      return NextResponse.json({ error: "A listing with this title already exists" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to create listing" }, { status: 500 });
  }
}
