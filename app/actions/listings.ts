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

  // Build location payload depending on input shape
  let locPayload: any = {};
  if (typeof location === "string") {
    if (location.includes(",")) {
      const [country, city, town] = location.split(",").map((s) => s.trim());
      const created = await prisma.location.create({ data: { country, city, town } });
      locPayload = { location: { connect: { id: created.id } } };
    } else {
      // assume it's an id
      locPayload = { location: { connect: { id: location } } };
    }
  } else if (location && "id" in (location as any) && (location as any).id) {
    locPayload = { location: { connect: { id: (location as any).id } } };
  } else if (location && (location as any).country) {
    locPayload = { location: { create: { country: (location as any).country || "", city: (location as any).city || "", town: (location as any).town || "" } } };
  }

  const base: any = {
    title,
    price,
    image,
    userId: decoded.userId,
  };

  const newListing = await prisma.rentHeavenUnit.create({
    data: Object.assign(base, locPayload),
  });

  revalidatePath("/listings");
  return newListing;
}
