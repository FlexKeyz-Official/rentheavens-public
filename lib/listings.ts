import prisma from "@/lib/prisma";

export type ListingSummary = { id: string };

export async function getAllListings(): Promise<ListingSummary[]> {
  // Return minimal fields required by sitemap (id)
  try {
    const listings = await prisma.rentHeavenUnit.findMany({
      where: { status: "APPROVED" },
      select: { id: true },
    });

    return listings as ListingSummary[];
  } catch (err) {
    // If the database is not available (e.g. local dev or CI), return
    // an empty array to avoid failing builds. In development, provide
    // a small set of sample ids for convenience.
    console.error("getAllListings: failed to fetch listings, returning fallback:", err);
    if (process.env.NODE_ENV === "development") {
      return [
        { id: "sample-1" },
        { id: "sample-2" },
      ];
    }
    return [];
  }
}
