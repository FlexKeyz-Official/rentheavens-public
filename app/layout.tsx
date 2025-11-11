import "./globals.css";
import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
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
        {/* Removed fixed top padding so page content sits directly under the navbar */}
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}