import AmbassadorPage from "./AmbassadorPage";

export const metadata = {
  title: "Ambassador Program",
  description: "Join the RentHeavens ambassador program and earn commissions.",
  alternates: {
    canonical: "/dashboard/ambassador",
  },
  openGraph: {
    title: "Ambassador Program",
    description: "Join the RentHeavens ambassador program and earn commissions.",
    url: "https://rentheavens.com/dashboard/ambassador",
    siteName: "RentHeavens",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ambassador Program",
    description: "Join the RentHeavens ambassador program and earn commissions.",
    images: ["/og-image.png"],
  },
} as const;

export default function Ambassador() {
  return <AmbassadorPage />;
}
