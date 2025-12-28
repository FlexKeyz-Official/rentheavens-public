// app/layout.tsx
import "./globals.css";
import type { ReactNode } from "react";
import type { Metadata } from "next";

import Navbar from "@/components/Navbar";
import LanguageProvider from "@/components/LanguageProvider";
import Footer from "@/components/Footer";
import BackToTop from "@/components/BackToTop";
import { connectPrisma } from "../lib/prisma";

// -------------------------------------
// Initialize database connection (server-side)
// -------------------------------------
connectPrisma().catch((error) => {
  console.error("Failed to connect to the database:", error);
});

// -------------------------------------
// Global Metadata (SEO + PWA + Social)
// -------------------------------------
export const metadata: Metadata = {
  title: {
    default: "RentHeavens",
    template: "%s | RentHeavens",
  },
  description: "Find the perfect rental property with RentHeavens.",
  manifest: "/manifest.json",
  metadataBase: new URL("https://rentheavens.com"),

  alternates: {
    canonical: "/",
  },

  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },

  openGraph: {
    title: "RentHeavens",
    description: "Find the perfect rental property with RentHeavens.",
    url: "https://rentheavens.com",
    siteName: "RentHeavens",
    images: [
      {
        url: "/og-image.png",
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
    images: ["/og-image.png"],
  },
};

// -------------------------------------
// Viewport Configuration
// -------------------------------------
export const viewport = {
  themeColor: "#000000",
};

// -------------------------------------
// Root Layout
// -------------------------------------
export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <body className="m-0 p-0 flex flex-col min-h-screen">
        <LanguageProvider>
          <Navbar />
          <main
            className="flex-1"
            style={{ paddingTop: "var(--nav-height, 60px)" }}
          >
            {children}
          </main>
          <Footer />
          <BackToTop />
        </LanguageProvider>
      </body>
    </html>
  );
}
