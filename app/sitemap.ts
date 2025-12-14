import { getAllListings, ListingSummary } from "@/lib/listings";

export default async function sitemap() {
  let listings: ListingSummary[] = [];
  try {
    listings = await getAllListings();
  } catch (err) {
    console.error("sitemap: failed to get listings, continuing with defaults:", err);
    listings = [];
  }

  const listingUrls = listings.map((l: ListingSummary) => ({
    url: `https://www.rentheavens.com/listings/${l.id}`,
    lastModified: new Date(),
  }));

  return [
    {
      url: "https://www.rentheavens.com",
      lastModified: new Date(),
    },
    ...listingUrls,
  ];
}
