import { NextResponse } from "next/server";
import prisma from "@/lib/prisma"; // make sure you have prisma client setup
import { cookies } from "next/headers";
import fs from "fs";
import path from "path";
import jwt from "jsonwebtoken";

// This route uses Node.js-only APIs (fs, path, prisma, jsonwebtoken).
// Ensure Next runs this handler in the Node runtime instead of the Edge runtime.
export const runtime = "nodejs";

const JWT_SECRET = process.env.JWT_SECRET || "";


function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function POST(req: Request) {
  try {
    // Support Authorization header fallback or cookie
    const headerAuth = req.headers.get("authorization") || "";
    const bearerToken = headerAuth.startsWith("Bearer ") ? headerAuth.replace(/^Bearer\s+/i, "") : undefined;

    const cookieStore = cookies();
    const cookieToken = (await cookieStore).get("rh_token")?.value;

    const token = bearerToken || cookieToken;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (!JWT_SECRET) {
      console.error("Missing JWT_SECRET environment variable in listings create route");
      return NextResponse.json({ error: "Server misconfiguration: missing JWT secret" }, { status: 500 });
    }

    let decoded: any;
    try {
      decoded = jwt.verify(token, JWT_SECRET) as { id: string };
    } catch (verifyErr: any) {
      console.error("JWT verify failed:", verifyErr?.message || verifyErr);
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 });
    }
    const userId = decoded.id;

    // Parse form data from the Web Request (App Router). Request.formData() returns a FormData
    // with File/Blob entries which we can read and write to disk.
    const formData = await (req as Request).formData();
    const title = formData.get("title")?.toString() || "";
    const price = formData.get("price")?.toString() || "";
    const location = formData.get("location")?.toString() || "";

    if (!title || !price || !location) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Create listing first to obtain ID (safer folder name and avoids collisions)
    // Check if user is admin to set status
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const isAdmin = user?.role === 'ADMIN';

    // Resolve or create Location separately, then create listing with locationId.
    const locationValue = (location as string).trim();
    const uuidRegex = /^[0-9a-fA-F-]{36}$/;
    let resolvedLocationId: string | null = null;

    if (uuidRegex.test(locationValue)) {
      // Treat as existing Location id
      resolvedLocationId = locationValue;
    } else if (locationValue.includes(",")) {
      const [country, city, town] = locationValue.split(",").map((s) => s.trim());
      // Try to find an existing location first (exact match)
      const existing = await prisma.location.findFirst({ where: { country, city, town } });
      if (existing) {
        resolvedLocationId = existing.id;
      } else {
        const createdLoc = await prisma.location.create({ data: { country: country || "", city: city || "", town: town || "" } });
        resolvedLocationId = createdLoc.id;
      }
    } else if (locationValue) {
      // fallback: create a location with country only
      const existing = await prisma.location.findFirst({ where: { country: locationValue, city: "", town: "" } });
      if (existing) {
        resolvedLocationId = existing.id;
      } else {
        const createdLoc = await prisma.location.create({ data: { country: locationValue, city: "", town: "" } });
        resolvedLocationId = createdLoc.id;
      }
    }

    const listing = await prisma.rentHeavenUnit.create({
      data: {
        title: title.trim(),
        price: parseFloat(price as string),
        locationId: resolvedLocationId,
        userId,
        status: isAdmin ? 'APPROVED' : 'PENDING', // Auto-approve if admin
      },
    });

    // Prepare target folder: public/listings/<slug>-<id>
    const slug = slugify(title as string) || `listing-${listing.id}`;
    const folderName = `${slug}-${listing.id}`;
    const uploadDir = path.join(process.cwd(), "public/listings", folderName);
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    // Collect files from FormData entries. Keep at most 10 images.
    const fileList: any[] = [];
    for (const entry of formData.entries()) {
      const [key, value] = entry as [string, any];
      // value is a File/Blob in web FormData
      if (value && typeof value === "object" && typeof value.arrayBuffer === "function") {
        fileList.push(value);
      }
    }

    // Limit to 10 images
    const MAX = 10;
    const savedFiles: string[] = [];
    for (let i = 0; i < Math.min(fileList.length, MAX); i++) {
      const file = fileList[i];
      const timestamp = Date.now();
      let originalName = file.name as string;
      if (!originalName || typeof originalName !== "string") {
        // If no name, fallback to timestamp with no extension
        originalName = `${timestamp}`;
      }
      // Preserve extension if present
      const extMatch = originalName.match(/\.[a-zA-Z0-9]+$/);
      const ext = extMatch ? extMatch[0] : "";
      const baseName = originalName.replace(/\.[a-zA-Z0-9]+$/, "");
      const safeBase = baseName.replace(/[^a-zA-Z0-9\-_.]/g, "_");
      const filename = `${i + 1}-${timestamp}-${safeBase}${ext}`;
      const filepath = path.join(uploadDir, filename);

      try {
        // file is a Web File/Blob; convert to Buffer then write
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        fs.writeFileSync(filepath, buffer);
        savedFiles.push(`/listings/${folderName}/${filename}`);
      } catch (fileErr) {
        console.error(`Failed to save image file: ${filename}`, fileErr);
        return NextResponse.json({ error: `Failed to save image file: ${filename}` }, { status: 500 });
      }
    }

    // If we saved at least one file, set primary image to the first
    if (savedFiles.length > 0) {
      await prisma.rentHeavenUnit.update({ where: { id: listing.id }, data: { image: savedFiles[0] } });
      (listing as any).image = savedFiles[0];
    }

    // Return listing plus images array
    return NextResponse.json({ listing: { ...listing, images: savedFiles } });
  } catch (err: any) {
    console.error("CREATE LISTING ERROR:", err?.stack || err?.message || err);
    // Provide the error message to help debugging in dev. In production, avoid exposing internal errors.
    return NextResponse.json({ error: err?.message || "Failed to create listing" }, { status: 500 });
  }
}
