"use server";

import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { revalidatePath } from "next/cache";

function verifyLandlord(token: string) {
  const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { role?: string; userId: string };
  if (decoded.role !== "LANDLORD" && decoded.role !== "ADMIN") throw new Error("Forbidden");
  return decoded;
}

export async function createListing(
  token: string,
  title: string,
  price: number,
  location: string | { country?: string; city?: string; town?: string } | { id: string },
  image?: string
) {
  const decoded = verifyLandlord(token);

  // Resolve/create location and use locationId in the listing create payload
  let resolvedLocationId: string | null = null;
  if (typeof location === "string") {
    if (location.includes(",")) {
      const [country, city, town] = location.split(",").map((s: string) => s.trim());
      const existing = await prisma.location.findFirst({ where: { country, city, town } });
      if (existing) resolvedLocationId = existing.id;
      else {
        const created = await prisma.location.create({ data: { country, city, town } });
        resolvedLocationId = created.id;
      }
    } else {
      // assume it's an id
      resolvedLocationId = location;
    }
  } else if (location && "id" in (location as any) && (location as any).id) {
    resolvedLocationId = (location as any).id;
  } else if (location && (location as any).country) {
    const { country, city, town } = location as any;
    const existing = await prisma.location.findFirst({ where: { country, city, town } });
    if (existing) resolvedLocationId = existing.id;
    else {
      const created = await prisma.location.create({ data: { country: country || "", city: city || "", town: town || "" } });
      resolvedLocationId = created.id;
    }
  }

  const base: any = {
    title,
    price,
    image,
    userId: decoded.userId,
    locationId: resolvedLocationId,
  };

  const newListing = await prisma.rentHeavenUnit.create({ data: base });

  revalidatePath("/listings");
  return newListing;
}
