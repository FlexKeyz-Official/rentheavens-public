// app/layout.tsx
import "./globals.css";
import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import LanguageProvider from "@/components/LanguageProvider";
import Footer from "@/components/Footer";
import BackToTop from "@/components/BackToTop";
import { connectPrisma } from "../lib/prisma";

// Initialize database connection
connectPrisma().catch((error) => {
  console.error("Failed to connect to the database:", error);
});

// --- Global metadata including SEO and social previews ---
export const metadata = {
  title: "RentHeavens",
  description: "Find the perfect rental property with RentHeavens.",
  icons: {
    icon: "/favicon.ico",
    apple: "/favicon.png",
    shortcut: "/favicon-32x32.png",
  },
  openGraph: {
    title: "RentHeavens",
    description: "Find the perfect rental property with RentHeavens.",
    url: "https://www.rentheavens.com",
    siteName: "RentHeavens",
    images: [
      {
        url: "https://www.rentheavens.com/og-image.png", // Put your social preview image in public/
        width: 1200,
        height: 630,
        alt: "RentHeavens Social Preview",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "RentHeavens",
    description: "Find the perfect rental property with RentHeavens.",
    images: ["https://www.rentheavens.com/og-image.png"],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="m-0 p-0 flex flex-col min-h-screen">
        <LanguageProvider>
          <Navbar />
          <main className="flex-1" style={{ paddingTop: "var(--nav-height, 60px)" }}>
            {children}
          </main>
          <Footer />
          <BackToTop />
        </LanguageProvider>
      </body>
    </html>
  );
}
