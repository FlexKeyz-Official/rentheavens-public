"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type ListingSummary = {
  id: string;
  title: string;
  price: number;
  location: string;
  image?: string | null;
  status?: string;
  userId?: string;
};

export default function ListingsPage() {
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function fetchListings() {
      try {
        // First fetch the current user to check their role and ID
        const meRes = await fetch("/api/me");
        const currentUser = meRes.ok ? await meRes.json() : null;

        const res = await fetch("/api/listings");
        if (!res.ok) throw new Error(`Failed to load (${res.status})`);
        const data = await res.json();
        if (!mounted) return;
        // API may return { listings: [...] } or an array; handle both.
        const items: ListingSummary[] = Array.isArray(data)
          ? data
          : data.listings || [];

        // Show approved listings and any pending listings owned by current user
        setListings(items.filter(i => 
          i.status === "APPROVED" || 
          (currentUser && (
            currentUser.id === i.userId || 
            currentUser.role === 'ADMIN'
          ))
        ));
      } catch (err: any) {
        console.error("Error fetching listings:", err);
        setError(err.message || "Failed to load listings");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchListings();
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) return <p className="text-center mt-20">Loading...</p>;
  if (error) return <p className="text-center mt-20 text-red-600">{error}</p>;
  if (!listings || listings.length === 0) return <p className="text-center mt-20">No listings available</p>;

  return (
    <div className="max-w-6xl mx-auto p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {listings.map((l) => (
        <Link key={l.id} href={`/listings/${l.id}`} className="block bg-white rounded-lg shadow hover:shadow-md overflow-hidden">
          <div className="h-44 bg-gray-100">
            {l.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={l.image} alt={l.title} className="w-full h-44 object-cover" />
            ) : (
              <div className="w-full h-44 flex items-center justify-center text-gray-400">No image</div>
            )}
          </div>
          <div className="p-4">
            <h3 className="font-semibold text-lg">{l.title}</h3>
            <p className="text-sm text-gray-500">{l.location}</p>
            <p className="mt-2 font-medium">GH₵{l.price}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
