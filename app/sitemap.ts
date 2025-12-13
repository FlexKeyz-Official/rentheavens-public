import { getAllListings, ListingSummary } from "@/lib/listings";

export default async function sitemap() {
  const listings: ListingSummary[] = await getAllListings();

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
