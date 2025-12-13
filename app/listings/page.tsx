export const metadata = {
  title: "Explore Listings",
  description: "Browse approved rental listings across locations on RentHeavens.",
  openGraph: {
    title: "Explore Listings",
    description: "Find apartments, homes, and rooms available to rent.",
    url: "https://www.rentheavens.com/listings",
    siteName: "RentHeavens",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Explore Listings",
    description: "Find your next rental.",
    images: ["/og-image.png"],
  },
} as const;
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
  const PAGE_SIZE = 32;
  const [currentPage, setCurrentPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");

  useEffect(() => {
    let mounted = true;
    async function fetchListings() {
      try {
        const meRes = await fetch("/api/me");
        const meData = meRes.ok ? await meRes.json() : null;
        const currentUser = meData ? (meData.user ?? meData) : null;

        // prefer region from logged-in user or localStorage fallback
        let preferredRegion: string | null = null;
        try {
          preferredRegion = currentUser?.region || (typeof window !== 'undefined' ? localStorage.getItem('rh_region') : null) || null;
        } catch (e) {
          preferredRegion = currentUser?.region || null;
        }

        const res = await fetch("/api/listings");
        if (!res.ok) throw new Error(`Failed to load (${res.status})`);
        const data = await res.json();
        if (!mounted) return;

        const items: ListingSummary[] = Array.isArray(data)
          ? data
          : data.listings || [];

        // Filter by approval/ownership first
        let visible = items.filter(
          (i) =>
            i.status === "APPROVED" ||
            (currentUser && (currentUser.id === i.userId || currentUser.role === "ADMIN"))
        );

        // If user has a preferred region and no explicit region query param, filter listings to that region
        try {
          const params = new URLSearchParams(window.location.search);
          const explicitRegion = params.get('region');
          if (preferredRegion && !explicitRegion) {
            const pr = String(preferredRegion).toLowerCase();
            visible = visible.filter((i) => (i.location || '').toLowerCase().includes(pr));
          }
        } catch (e) {
          // if window not available or error, skip region filtering
        }

        setListings(visible);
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

  // Sync search input when URL params change
  useEffect(() => {
    setSearchInput(clientParams?.get("q") || "");
    setCurrentPage(1);
  }, [clientParams]);

  // When the search input changes, update clientParams and the URL (debounced)
  useEffect(() => {
    const t = setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (searchInput) params.set("q", searchInput);
      else params.delete("q");
      const newUrl = `${window.location.pathname}?${params.toString()}`;
      window.history.replaceState({}, '', newUrl);
      setClientParams(new URLSearchParams(params));
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  function handleSearchSubmit() {
    const params = new URLSearchParams(window.location.search);
    if (searchInput) params.set('q', searchInput);
    else params.delete('q');
    const newUrl = params.toString() ? `${window.location.pathname}?${params.toString()}` : window.location.pathname;
    window.history.pushState({}, '', newUrl);
    setClientParams(new URLSearchParams(params));
    setCurrentPage(1);
  }

  function handleClear() {
    setSearchInput('');
    const params = new URLSearchParams(window.location.search);
    params.delete('q');
    const newUrl = params.toString() ? `${window.location.pathname}?${params.toString()}` : window.location.pathname;
    window.history.pushState({}, '', newUrl);
    setClientParams(new URLSearchParams(params));
    setCurrentPage(1);
  }

  if (loading) return <p className="text-center mt-20">Loading...</p>;
  if (error) return <p className="text-center mt-20 text-red-600">{error}</p>;
  if (!filtered || filtered.length === 0)
    return <div className="max-w-6xl mx-auto p-4"><p className="text-center mt-20">No listings available</p></div>;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="max-w-6xl mx-auto p-4">
      {/* Responsive search bar (SearchHero-style) */}
      <div className="mb-4 w-full flex flex-col items-center">
        <div className="w-full max-w-3xl flex items-center gap-3 bg-white/90 p-2 rounded-full border border-gray-200">
          <input
            aria-label="Search listings"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSearchSubmit(); } }}
            placeholder="Search listings by title or location..."
            className="flex-1 outline-none px-3 py-2 bg-transparent text-sm"
          />

          <button onClick={handleSearchSubmit} className="px-4 py-2 bg-pink-600 text-white rounded-full text-sm">Search</button>
          <button onClick={handleClear} className="px-3 py-1 bg-gray-100 rounded-full text-sm">Clear</button>
        </div>
        <div className="w-full max-w-3xl mt-2 flex justify-between text-sm text-gray-600">
          <span>{filtered.length} results</span>
          <span>Page {currentPage} of {Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))}</span>
        </div>
      </div>

      <div
        className="
          grid 
          grid-cols-2   /* ✅ Two columns on all small screens */
          sm:grid-cols-2 
          md:grid-cols-3 
          lg:grid-cols-4 
          gap-4
        "
      >
        {paged.map((l) => (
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

      {/* Pagination controls */}
      <div className="mt-6 flex items-center justify-center gap-3">
        <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="px-3 py-1 bg-gray-100 rounded">Prev</button>
        <div className="flex items-center gap-2">
          <span className="text-sm">Page</span>
          <strong>{currentPage}</strong>
          <span className="text-sm">of {totalPages}</span>
        </div>
        <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="px-3 py-1 bg-gray-100 rounded">Next</button>
      </div>
    </div>
  );
}
