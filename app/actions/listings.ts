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
  location: string,
  image?: string
) {
  const decoded = verifyLandlord(token);

  const newListing = await prisma.rentHeavenUnit.create({
    data: {
      title,
      price,
      location,
      image,
      userId: decoded.userId
    },
  });

  revalidatePath("/listings");
  return newListing;
}
