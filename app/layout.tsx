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
// Organization JSON-LD for Google Knowledge Panel
// -------------------------------------
const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://rentheavens.com/#organization",
  name: "RentHeavens",
  url: "https://rentheavens.com",
  logo: "https://rentheavens.com/favicon-512.png",
  description: "Find the perfect rental property in Ghana with RentHeavens. Browse apartments, homes, and rooms available for rent.",
  sameAs: [
    // Add your social media profiles here
    // "https://twitter.com/rentheavens",
    // "https://facebook.com/rentheavens",
  ],
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer service",
    url: "https://rentheavens.com/contact",
  },
};

// Website JSON-LD for sitelinks search box
const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://rentheavens.com/#website",
  name: "RentHeavens",
  url: "https://rentheavens.com",
  publisher: {
    "@id": "https://rentheavens.com/#organization",
  },
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: "https://rentheavens.com/listings?q={search_term_string}",
    },
    "query-input": "required name=search_term_string",
  },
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
      <head>
        {/* Organization Schema for Google Knowledge Panel */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd),
          }}
        />
        {/* Website Schema for Sitelinks Search */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteJsonLd),
          }}
        />
      </head>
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
