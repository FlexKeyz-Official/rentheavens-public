import type { Metadata } from "next";
import { getListingForSEO } from "@/lib/listings";
import ListingContent from "./ListingContent";

const BASE_URL = "https://rentheavens.com";

// Helper to format price period for display
function formatPricePeriod(period: string | null): string {
  if (!period) return "";
  const p = period.toUpperCase();
  switch (p) {
    case "PER_MONTH":
    case "MONTHLY":
      return "month";
    case "PER_NIGHT":
      return "night";
    case "ANNUALLY":
    case "YEARLY":
      return "year";
    case "WEEKLY":
      return "week";
    case "DAILY":
      return "day";
    default:
      return period.toLowerCase();
  }
}

// Dynamic metadata generation for SEO
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListingForSEO(id);

  if (!listing) {
    return {
      title: "Listing Not Found",
      description: "This listing could not be found or is pending approval.",
    };
  }

  const priceText = listing.pricePeriod
    ? `GH₵${listing.price.toLocaleString()}/${formatPricePeriod(listing.pricePeriod)}`
    : `GH₵${listing.price.toLocaleString()}`;

  const locationText = listing.location || listing.city || "Ghana";
  const description =
    listing.description?.slice(0, 160) ||
    `${listing.title} available for rent in ${locationText}. ${priceText}. Book now on RentHeavens.`;

  const imageUrl = listing.image
    ? listing.image.startsWith("http")
      ? listing.image
      : `${BASE_URL}${listing.image}`
    : `${BASE_URL}/og-image.png`;

  return {
    title: `${listing.title} - Rent in ${locationText}`,
    description,
    keywords: [
      listing.title,
      "rental",
      "rent",
      listing.category || "property",
      locationText,
      listing.city || "",
      listing.country || "Ghana",
      "RentHeavens",
      ...listing.amenities.slice(0, 5),
    ].filter(Boolean),
    alternates: {
      canonical: `/listings/${listing.id}`,
    },
    openGraph: {
      title: `${listing.title} | ${priceText}`,
      description,
      url: `${BASE_URL}/listings/${listing.id}`,
      siteName: "RentHeavens",
      type: "website",
      locale: "en_GH",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: listing.title,
        },
        // Add additional images for rich previews
        ...listing.images.slice(0, 3).map((img) => ({
          url: img.startsWith("http") ? img : `${BASE_URL}${img}`,
          width: 800,
          height: 600,
          alt: listing.title,
        })),
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${listing.title} | ${priceText}`,
      description,
      images: [imageUrl],
    },
    robots: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  };
}

// Generate JSON-LD structured data for rich snippets
function generateJsonLd(listing: NonNullable<Awaited<ReturnType<typeof getListingForSEO>>>) {
  const imageUrl = listing.image
    ? listing.image.startsWith("http")
      ? listing.image
      : `${BASE_URL}${listing.image}`
    : `${BASE_URL}/og-image.png`;

  const allImages = [
    imageUrl,
    ...listing.images.map((img) =>
      img.startsWith("http") ? img : `${BASE_URL}${img}`
    ),
  ];

  // Determine unit code for price specification
  const unitCode = (() => {
    const p = listing.pricePeriod?.toUpperCase();
    switch (p) {
      case "PER_MONTH":
      case "MONTHLY":
        return "MON";
      case "PER_NIGHT":
      case "DAILY":
        return "DAY";
      case "WEEKLY":
        return "WEE";
      case "ANNUALLY":
      case "YEARLY":
        return "ANN";
      default:
        return "MON";
    }
  })();

  // RealEstateListing / Product structured data
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    "@id": `${BASE_URL}/listings/${listing.id}`,
    name: listing.title,
    description: listing.description || `${listing.title} available for rent on RentHeavens`,
    url: `${BASE_URL}/listings/${listing.id}`,
    image: allImages,
    datePosted: listing.createdAt.toISOString(),
    dateModified: listing.updatedAt.toISOString(),
    offers: {
      "@type": "Offer",
      price: listing.price,
      priceCurrency: "GHS",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: listing.price,
        priceCurrency: "GHS",
        unitCode: unitCode,
      },
      availability: listing.availability
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${BASE_URL}/listings/${listing.id}`,
      seller: {
        "@type": "Organization",
        name: "RentHeavens",
        url: BASE_URL,
      },
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: listing.city || undefined,
      addressCountry: listing.country || "GH",
    },
    ...(listing.amenities.length > 0 && {
      amenityFeature: listing.amenities.map((amenity) => ({
        "@type": "LocationFeatureSpecification",
        name: amenity,
        value: true,
      })),
    }),
    ...(listing.category && {
      category: listing.category,
    }),
  };

  // BreadcrumbList for navigation
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: BASE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Listings",
        item: `${BASE_URL}/listings`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: listing.title,
        item: `${BASE_URL}/listings/${listing.id}`,
      },
    ],
  };

  return { jsonLd, breadcrumbJsonLd };
}

export default async function ListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const listing = await getListingForSEO(id);

  // Generate structured data if listing exists
  const structuredData = listing ? generateJsonLd(listing) : null;

  return (
    <>
      {/* JSON-LD Structured Data for Rich Snippets */}
      {structuredData && (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(structuredData.jsonLd),
            }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(structuredData.breadcrumbJsonLd),
            }}
          />
        </>
      )}
      <ListingContent listingId={id} />
    </>
  );
}
