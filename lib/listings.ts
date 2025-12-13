import prisma from "@/lib/prisma";

export type ListingSummary = { id: string };

export async function getAllListings(): Promise<ListingSummary[]> {
  // Return minimal fields required by sitemap (id)
  const listings = await prisma.rentHeavenUnit.findMany({
    where: { status: "APPROVED" },
    select: { id: true },
  });

  return listings as ListingSummary[];
}
