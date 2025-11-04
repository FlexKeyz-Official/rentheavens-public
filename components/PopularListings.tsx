"use client";

import { useEffect, useState } from "react";
import ListingCard from "@/components/ListingCard";

type Listing = {
  id: string;
  title: string;
  price: number;
  location: string;
  image?: string;
  status?: string;
};

export default function PopularListings() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchListings() {
      try {
        const res = await fetch("/api/listings");
        if (!res.ok) throw new Error("Failed to fetch listings");

        const data = await res.json();

        // API may return either an array or an object { listings: [...] }.
        const items: any[] = Array.isArray(data) ? data : data.listings || [];

  // 🧠 Only include listings that are both approved and marked as popular
  const popular = items.filter((item: any) => item?.status === "APPROVED" && item?.isPopular === true);

        setListings(popular as Listing[]);
      } catch (err) {
        console.error("Error fetching listings:", err);
        setListings([]); // prevent undefined
      } finally {
        setLoading(false);
      }
    }

    fetchListings();
  }, []);

  if (loading) return <p className="text-center mt-8">Loading listings...</p>;

  if (!listings || listings.length === 0)
    return (
      <p className="text-center text-gray-500 mt-8">
        No listings available right now.
      </p>
    );

  return (
    <section className="max-w-7xl mx-auto py-12 px-4">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
        Popular Listings
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-8 justify-items-center">
        {listings.map((item) => (
          <ListingCard key={item.id} listing={item} />
        ))}
      </div>
    </section>
  );
}
