"use client";

import { useEffect, useMemo, useState } from "react";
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
  const [clientParams, setClientParams] = useState<URLSearchParams | null>(null);

  useEffect(() => {
    let mounted = true;
    async function fetchListings() {
      try {
        const meRes = await fetch("/api/me");
        const meData = meRes.ok ? await meRes.json() : null;
        const currentUser = meData ? (meData.user ?? meData) : null;

        const res = await fetch("/api/listings");
        if (!res.ok) throw new Error(`Failed to load (${res.status})`);
        const data = await res.json();
        if (!mounted) return;

        const items: ListingSummary[] = Array.isArray(data)
          ? data
          : data.listings || [];

        setListings(
          items.filter(
            (i) =>
              i.status === "APPROVED" ||
              (currentUser &&
                (currentUser.id === i.userId ||
                  currentUser.role === "ADMIN"))
          )
        );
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

  // read query params on client only to avoid prerender issues
  useEffect(() => {
    if (typeof window === "undefined") return;
    setClientParams(new URLSearchParams(window.location.search));
    const onPop = () => setClientParams(new URLSearchParams(window.location.search));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // apply search filters from query params
  const filtered = useMemo(() => {
    const params = clientParams;
    const q = params ? (params.get("q") || "").toLowerCase() : "";
    const country = params ? (params.get("country") || "").toLowerCase() : "";
    const region = params ? (params.get("region") || "").toLowerCase() : "";
    const cityQ = params ? (params.get("city") || "").toLowerCase() : "";
    const townQ = params ? (params.get("town") || "").toLowerCase() : "";
    const minP = params ? (parseFloat(params.get("minPrice") || "") || null) : null;
    const maxP = params ? (parseFloat(params.get("maxPrice") || "") || null) : null;

    return listings.filter((l) => {
      const title = (l.title || "").toLowerCase();
      const location = (l.location || "").toLowerCase();
      const price = Number(l.price || 0);

      if (q && !title.includes(q) && !location.includes(q)) return false;
      if (country && !location.includes(country)) return false;
      if (region && !location.includes(region)) return false;
      if (cityQ && !location.includes(cityQ)) return false;
      if (townQ && !location.includes(townQ)) return false;
      if (minP !== null && !Number.isNaN(minP) && price < minP) return false;
      if (maxP !== null && !Number.isNaN(maxP) && price > maxP) return false;

      return true;
    });
  }, [listings, clientParams]);

  if (loading) return <p className="text-center mt-20">Loading...</p>;
  if (error) return <p className="text-center mt-20 text-red-600">{error}</p>;
  if (!filtered || filtered.length === 0)
    return <p className="text-center mt-20">No listings available</p>;

  return (
    <div
      className="
        max-w-6xl 
        mx-auto 
        p-4 
        grid 
        grid-cols-2   /* ✅ Two columns on all small screens */
        sm:grid-cols-2 
        md:grid-cols-3 
        lg:grid-cols-4 
        gap-4
      "
    >
      {filtered.map((l) => (
        <Link
          key={l.id}
          href={`/listings/${l.id}`}
          className="
            block 
            bg-white 
            rounded-xl 
            shadow-sm 
            hover:shadow-md 
            overflow-hidden 
            transition-transform 
            hover:scale-[1.02] 
            active:scale-[0.98]
          "
        >
          <div className="h-40 bg-gray-100">
            {l.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={l.image}
                alt={l.title}
                className="w-full h-40 object-cover"
              />
            ) : (
              <div className="w-full h-40 flex items-center justify-center text-gray-400">
                No image
              </div>
            )}
          </div>
          <div className="p-3">
            <h3 className="font-semibold text-base truncate">{l.title}</h3>
            <p className="text-sm text-gray-500 truncate">{l.location}</p>
            <p className="mt-1 font-medium text-gray-700">GH₵{l.price}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
