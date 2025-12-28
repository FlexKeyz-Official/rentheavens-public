import CreateForm from "./CreateForm";

export const metadata = {
  title: "Create Listing",
  description: "Create a new rental listing on RentHeavens.",
  alternates: {
    canonical: "/create",
  },
  openGraph: {
    title: "Create Listing",
    description: "Create a new rental listing on RentHeavens.",
    url: "https://rentheavens.com/create",
    siteName: "RentHeavens",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Create Listing",
    description: "Create a new rental listing on RentHeavens.",
    images: ["/og-image.png"],
  },
} as const;

export default function CreatePage() {
  return <CreateForm />;
}
