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
  isPopular?: boolean;
};

export default function PopularListings() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [scrollIndex, setScrollIndex] = useState(0);
  const [isDesktop, setIsDesktop] = useState(false);

  const maxDesktopCols = 8;
  const maxMobileItems = 8;

  useEffect(() => {
    async function fetchListings() {
      try {
        const res = await fetch("/api/listings");
        if (!res.ok) throw new Error("Failed to fetch listings");
        const data = await res.json();
        const items: any[] = Array.isArray(data) ? data : data.listings || [];

        const popular = items.filter(
          (item: any) => item?.status === "APPROVED" && item?.isPopular === true
        );

        setListings(popular as Listing[]);
      } catch (err) {
        console.error("Error fetching listings:", err);
        setListings([]);
      } finally {
        setLoading(false);
      }
    }

    fetchListings();
  }, []);

  useEffect(() => {
    const checkDesktop = () => {
      if (typeof window !== "undefined") {
        setIsDesktop(window.innerWidth >= 1024);
      }
    };
    checkDesktop();
    window.addEventListener("resize", checkDesktop);
    return () => window.removeEventListener("resize", checkDesktop);
  }, []);

  useEffect(() => {
    if (!isDesktop || listings.length <= maxDesktopCols) return;
    let timer: NodeJS.Timeout;
    let userInteracted = false;
    const handleUserScroll = () => {
      userInteracted = true;
    };
    window.addEventListener("wheel", handleUserScroll, { passive: true });
    window.addEventListener("touchstart", handleUserScroll, { passive: true });
    timer = setInterval(() => {
      if (!userInteracted) {
        setScrollIndex(
          (prev) => (prev + 1) % Math.ceil(listings.length / maxDesktopCols)
        );
      }
    }, 5000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("wheel", handleUserScroll);
      window.removeEventListener("touchstart", handleUserScroll);
    };
  }, [isDesktop, listings.length]);

  const desktopVisible = isDesktop
    ? listings.slice(
        scrollIndex * maxDesktopCols,
        (scrollIndex + 1) * maxDesktopCols
      )
    : [];

  const mobileVisible = !isDesktop ? listings.slice(0, maxMobileItems) : [];

  if (loading)
    return <p className="text-center mt-8">Loading listings...</p>;

  if (!listings || listings.length === 0)
    return (
      <p className="text-center text-gray-500 mt-8">
        No listings available right now.
      </p>
    );

  return (
    <section className="max-w-7xl mx-auto  px-4">
      <h2 className="text-2xl font-bold text-white mb-6 text-center">
        Popular Listings
      </h2>

      {isDesktop ? (
        // 🖥️ Desktop: scrollable horizontal row
        <div
          className="flex overflow-x-auto gap-6 mt-8"
          style={{ scrollBehavior: "smooth" }}
        >
          {desktopVisible.map((item) => (
            <div key={item.id} style={{ minWidth: "12.5%" }}>
              <ListingCard listing={item} />
            </div>
          ))}
        </div>
      ) : (
        // 📱 Mobile: neat grid layout
        <div
          className="
            grid 
            grid-cols-2 
            sm:grid-cols-2 
            gap-3 
            mt-6
            px-1
          "
        >
          {mobileVisible.map((item) => (
            <div
              key={item.id}
              className="
                bg-white 
                rounded-2xl 
                shadow-sm 
                overflow-hidden 
                border border-gray-100 
                transition-transform 
                hover:scale-[1.02] 
                active:scale-[0.98]
              "
            >
              <ListingCard listing={item} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
