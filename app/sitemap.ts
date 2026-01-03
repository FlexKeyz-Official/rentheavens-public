import { MetadataRoute } from "next";
import { getAllListingsForSitemap, ListingSitemapData } from "@/lib/listings";

const BASE_URL = "https://rentheavens.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let listings: ListingSitemapData[] = [];
  try {
    listings = await getAllListingsForSitemap();
  } catch (err) {
    console.error("sitemap: failed to get listings, continuing with defaults:", err);
    listings = [];
  }

  // Static pages with high priority
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/listings`,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/contact`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  // Dynamic listing pages - high priority for individual rentals
  const listingUrls: MetadataRoute.Sitemap = listings.map((listing) => ({
    url: `${BASE_URL}/listings/${listing.id}`,
    lastModified: listing.updatedAt || new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.8,
    // Include images for Google Image search
    ...(listing.image && {
      images: [listing.image.startsWith("http") ? listing.image : `${BASE_URL}${listing.image}`],
    }),
  }));

  return [...staticPages, ...listingUrls];
}
