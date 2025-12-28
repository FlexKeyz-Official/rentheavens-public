import ListingsGrid from "./ListingsGrid";

export const metadata = {
  title: "Explore Listings",
  description: "Browse approved rental listings across locations on RentHeavens.",
  alternates: {
    canonical: "/listings",
  },
  openGraph: {
    title: "Explore Listings",
    description: "Find apartments, homes, and rooms available to rent.",
    url: "https://rentheavens.com/listings",
    siteName: "RentHeavens",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Explore Listings",
    description: "Find your next rental.",
    images: ["/og-image.png"],
  },
} as const;

export default function ListingsPage() {
  return <ListingsGrid />;
}
