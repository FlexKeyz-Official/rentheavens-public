"use client";

import Navbar from "@/components/Navbar";
import FilterBar from "@/components/FilterBar";
import ListingGrid from "@/components/ListingGrid";
import BackgroundSlideshow from "@/components/BackgroundSlideshow";

export default function ListingsPage() {
  return (
    <div className="relative min-h-screen overflow-hidden">

      {/* Background slideshow covering the entire page */}
      <BackgroundSlideshow />
      <div className="absolute inset-0 bg-black/60 z-0"></div>

      <Navbar />

      <main className="relative z-10 pt-24 pb-16">
        <section className="container mx-auto px-4">
          <h1 className="text-4xl font-bold text-white mt-8">
            Browse Rentals
          </h1>
          <p className="text-gray-200">Find your perfect home in Ghana</p>

          <FilterBar />

          {/* Centered grid */}
          <div className="flex justify-center mt-6">
            <ListingGrid />
          </div>
        </section>
      </main>
    </div>
  );
}
