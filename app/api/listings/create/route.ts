import { NextResponse } from "next/server";
import prisma from "@/lib/prisma"; // make sure you have prisma client setup
import { cookies } from "next/headers";
import fs from "fs";
import path from "path";
import jwt from "jsonwebtoken";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

// This route uses Node.js-only APIs (fs, path, prisma, jsonwebtoken).
// Ensure Next runs this handler in the Node runtime instead of the Edge runtime.
export const runtime = "nodejs";

const JWT_SECRET = process.env.JWT_SECRET || "";
// AWS S3 (optional)
const S3_BUCKET = process.env.AWS_S3_BUCKET || process.env.S3_BUCKET || "";
const S3_REGION = process.env.AWS_REGION || process.env.S3_REGION || "";
const S3_KEY = process.env.AWS_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY_ID || "";
const S3_SECRET = process.env.AWS_SECRET_ACCESS_KEY || process.env.S3_SECRET_ACCESS_KEY || "";
const S3_ENABLED = !!(S3_BUCKET && S3_REGION && S3_KEY && S3_SECRET);

// Cloudflare R2 (preferred for your deployment)
const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CF_R2_ACCOUNT_ID || "";
const CLOUDFLARE_ACCESS_KEY_ID = process.env.CLOUDFLARE_ACCESS_KEY_ID || process.env.R2_ACCESS_KEY_ID || "";
const CLOUDFLARE_SECRET_ACCESS_KEY = process.env.CLOUDFLARE_SECRET_ACCESS_KEY || process.env.R2_SECRET_ACCESS_KEY || "";
const CLOUDFLARE_BUCKET_NAME = process.env.CLOUDFLARE_BUCKET_NAME || process.env.CF_R2_BUCKET || "";
const CLOUDFLARE_BUCKET_URL = process.env.CLOUDFLARE_BUCKET_URL || process.env.CF_R2_PUBLIC_URL || "";
const R2_ENABLED = !!(CLOUDFLARE_BUCKET_NAME && CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_ACCESS_KEY_ID && CLOUDFLARE_SECRET_ACCESS_KEY);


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
    const mapUrl = formData.get("mapUrl")?.toString() || null;
  const pricePeriod = formData.get("pricePeriod")?.toString() || "PER_MONTH";
    // amenities may be passed as JSON string or comma-separated
    const amenitiesRaw = formData.get('amenities')?.toString();
    let amenities: string[] | undefined = undefined;
    if (typeof amenitiesRaw === 'string' && amenitiesRaw.trim() !== '') {
      try {
        if (amenitiesRaw.trim().startsWith('[')) {
          amenities = JSON.parse(amenitiesRaw);
        } else {
          amenities = amenitiesRaw.split(',').map(s => s.trim()).filter(Boolean);
        }
      } catch (e) {
        amenities = amenitiesRaw.split(',').map(s => s.trim()).filter(Boolean);
      }
    }
  // Support numeric availabilityCount (preferred) or legacy boolean availability
  const availabilityCountRaw = formData.get("availabilityCount")?.toString();
  let availability = true;
  let availabilityCount: number | undefined = undefined;
  if (typeof availabilityCountRaw === 'string' && availabilityCountRaw !== '') {
    const parsed = parseInt(availabilityCountRaw, 10);
    if (!isNaN(parsed)) {
      availabilityCount = parsed;
      availability = parsed > 0;
    }
  } else {
    const availabilityRaw = formData.get("availability")?.toString();
    availability = availabilityRaw === undefined || availabilityRaw === null ? true : (availabilityRaw === "true" || availabilityRaw === "on");
    availabilityCount = availability ? 1 : 0;
  }

  // Working days/hours (optional)
  const workingDaysVal = formData.get("workingDays")?.toString();
  const workingHoursVal = formData.get("workingHours")?.toString();
  const descriptionVal = formData.get("description")?.toString();
  const categoryIdVal = formData.get("categoryId")?.toString() || formData.get('category')?.toString();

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

    // Allow admin to optionally set owner (owner id or owner email passed as `owner` or `ownerId`)
    let targetUserId = userId;
    const ownerIdFromForm = formData.get('ownerId')?.toString() || formData.get('userId')?.toString();
    const ownerEmailFromForm = formData.get('owner')?.toString();
    if (isAdmin) {
      if (ownerIdFromForm) {
        // validate owner exists and is LANDLORD or ADMIN
        const cand = await prisma.user.findUnique({ where: { id: ownerIdFromForm } });
        if (cand && (cand.role === 'LANDLORD' || cand.role === 'ADMIN')) {
          targetUserId = cand.id;
        }
      } else if (ownerEmailFromForm) {
        const cand = await prisma.user.findFirst({ where: { email: ownerEmailFromForm } });
        if (cand && (cand.role === 'LANDLORD' || cand.role === 'ADMIN')) {
          targetUserId = cand.id;
        }
      }
    }

    // Use a typed-escape here because the Prisma schema may differ between dev and prod
    const createData: Record<string, any> = {
      title: title.trim(),
      price: parseFloat(price as string),
      pricePeriod: (pricePeriod as any) || undefined,
      availability,
      locationId: resolvedLocationId,
      mapUrl: mapUrl || null,
      userId: targetUserId,
      status: isAdmin ? 'APPROVED' : 'PENDING', // Auto-approve if admin
    };
    if (descriptionVal) createData.description = descriptionVal.trim();
    if (categoryIdVal) createData.category = { connect: { id: categoryIdVal } };
    if (workingDaysVal) createData.workingDays = workingDaysVal.trim();
    if (workingHoursVal) createData.workingHours = workingHoursVal.trim();
    if (typeof availabilityCount === 'number') createData.availabilityCount = availabilityCount;
    if (amenities && Array.isArray(amenities)) createData.amenities = amenities;

    const listing = await (prisma as any).rentHeavenUnit.create({ data: createData });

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
        // file is a Web File/Blob; convert to Buffer then write or upload
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        if (R2_ENABLED) {
          // Upload to Cloudflare R2 using S3 client configured for R2 with explicit credentials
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
            const keyName = `listings/${folderName}/${filename}`;
            await s3.send(new PutObjectCommand({ Bucket: CLOUDFLARE_BUCKET_NAME, Key: keyName, Body: buffer, ContentType: file.type || "application/octet-stream" }));
            const publicBase = CLOUDFLARE_BUCKET_URL || "https://pub-963bc3e7b5a94c2f96224c97853112d0.r2.dev";
            const publicUrl = `${publicBase}/${keyName}`;
            savedFiles.push(publicUrl);
          } catch (r2Err) {
            console.error("R2 upload failed, falling back to S3/local:", r2Err);
            if (S3_ENABLED) {
              // proceed to S3 handling below
            } else {
              if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
              fs.writeFileSync(filepath, buffer);
              savedFiles.push(`/listings/${folderName}/${filename}`);
            }
          }
        } else if (S3_ENABLED) {
          // Dynamically import AWS S3 client to keep dev environment lean if not used
          try {
            // Use a dynamic import via Function to avoid TypeScript trying to resolve the module at build time
            // If the AWS SDK isn't installed, this will throw and we'll fallback to local filesystem.
            const clientModule: any = await new Function('return import("@aws-sdk/client-s3")')();
            const { S3Client, PutObjectCommand } = clientModule;
            const s3 = new S3Client({ region: S3_REGION, credentials: { accessKeyId: S3_KEY, secretAccessKey: S3_SECRET } });
            const keyName = `listings/${folderName}/${filename}`;
            await s3.send(new PutObjectCommand({ Bucket: S3_BUCKET, Key: keyName, Body: buffer, ContentType: file.type || "application/octet-stream", ACL: "public-read" }));
            const publicUrl = `https://${S3_BUCKET}.s3.${S3_REGION}.amazonaws.com/${keyName}`;
            savedFiles.push(publicUrl);
          } catch (s3Err) {
            console.error("S3 upload failed, falling back to local filesystem:", s3Err);
            // fallback to local write if S3 upload fails
            if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
            fs.writeFileSync(filepath, buffer);
            savedFiles.push(`/listings/${folderName}/${filename}`);
          }
        } else {
          // Local filesystem (development). Note: on many deployment platforms the filesystem is ephemeral.
          if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
          fs.writeFileSync(filepath, buffer);
          savedFiles.push(`/listings/${folderName}/${filename}`);
        }
      } catch (fileErr) {
        console.error(`Failed to save image file: ${filename}`, fileErr);
        return NextResponse.json({ error: `Failed to save image file: ${filename}` }, { status: 500 });
      }
    }

    // If we saved files, set primary image and persist all images to DB
    if (savedFiles.length > 0) {
      try {
        await prisma.rentHeavenUnit.update({ where: { id: listing.id }, data: { image: savedFiles[0], images: savedFiles } });
      } catch (e) {
        console.warn('Failed to persist images array to DB, continuing:', e);
        // still set listing.image for response
        (listing as any).image = savedFiles[0];
      }
    }

    // Return listing plus images array
    return NextResponse.json({ listing: { ...listing, images: savedFiles } });
  } catch (err: any) {
    console.error("CREATE LISTING ERROR:", err?.stack || err?.message || err);
    // Provide the error message to help debugging in dev. In production, avoid exposing internal errors.
    return NextResponse.json({ error: err?.message || "Failed to create listing" }, { status: 500 });
  }
}
