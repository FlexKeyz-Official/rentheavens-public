import "./globals.css";
import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackToTop from "@/components/BackToTop";
import { connectPrisma } from "../lib/prisma";

// Initialize database connection
connectPrisma()
  .catch((error) => {
    console.error("Failed to connect to the database:", error);
  });

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="m-0 p-0 flex flex-col min-h-screen">
        <Navbar />
  {/* Use CSS variable for nav height so pages sit below fixed navbar */}
  <main className="flex-1" style={{ paddingTop: 'var(--nav-height, 60px)' }}>{children}</main>
        <Footer />
        <BackToTop />
      </body>
    </html>
  );
}