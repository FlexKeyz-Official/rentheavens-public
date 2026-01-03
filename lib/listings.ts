import prisma from "@/lib/prisma";

export type ListingSummary = { id: string };

export type ListingSitemapData = {
  id: string;
  title: string;
  image: string | null;
  updatedAt: Date;
};

export type ListingSEOData = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  pricePeriod: string | null;
  image: string | null;
  images: string[];
  location: string | null;
  city: string | null;
  country: string | null;
  category: string | null;
  amenities: string[];
  availability: boolean;
  createdAt: Date;
  updatedAt: Date;
};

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

export async function getAllListingsForSitemap(): Promise<ListingSitemapData[]> {
  try {
    const listings = await prisma.rentHeavenUnit.findMany({
      where: { status: "APPROVED" },
      select: {
        id: true,
        title: true,
        image: true,
        updatedAt: true,
      },
    });

    return listings;
  } catch (err) {
    console.error("getAllListingsForSitemap: failed to fetch listings:", err);
    return [];
  }
}

export async function getListingForSEO(id: string): Promise<ListingSEOData | null> {
  try {
    const listing = await prisma.rentHeavenUnit.findUnique({
      where: { id, status: "APPROVED" },
      select: {
        id: true,
        title: true,
        description: true,
        price: true,
        pricePeriod: true,
        image: true,
        images: true,
        availability: true,
        amenities: true,
        createdAt: true,
        updatedAt: true,
        location: {
          select: {
            city: true,
            town: true,
            country: true,
          },
        },
        category: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!listing) return null;

    return {
      id: listing.id,
      title: listing.title,
      description: listing.description,
      price: listing.price,
      pricePeriod: listing.pricePeriod,
      image: listing.image,
      images: listing.images || [],
      location: listing.location
        ? `${listing.location.town}, ${listing.location.city}`
        : null,
      city: listing.location?.city || null,
      country: listing.location?.country || null,
      category: listing.category?.name || null,
      amenities: listing.amenities || [],
      availability: listing.availability,
      createdAt: listing.createdAt,
      updatedAt: listing.updatedAt,
    };
  } catch (err) {
    console.error("getListingForSEO: failed to fetch listing:", err);
    return null;
  }
}
