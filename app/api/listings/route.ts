// app/api/listings/route.ts
import { NextResponse, NextRequest } from "next/server";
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
export async function GET(req: NextRequest) {
  try {
    // Try to get listings from DB, but handle unreachable DB gracefully
    let listings: RentHeavenUnit[] = [];
    try {
      listings = await prisma.rentHeavenUnit.findMany({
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

    const augmented = listings.map((l) => {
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
      } catch (e) {
        // ignore filesystem errors and return listing as-is
        console.error("Error reading listing images:", e);
      }
  const primary = l.image || "/placeholder.jpg";
  const primaryUrl = primary.startsWith("http") ? primary : `${reqOrigin}${primary}`;
  // If the primary image is a full URL (e.g., uploaded to R2), include it in images
  const images = primary.startsWith("http") ? [primaryUrl] : [];
  return { ...l, images, image: primaryUrl };
    });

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
    const { title, price, location, image } = await req.json();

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

    const listing = await prisma.rentHeavenUnit.create({
      data: {
        title: title.trim(),
        price: numericPrice,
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
