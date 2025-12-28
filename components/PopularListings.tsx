"use client";

import { useEffect, useState, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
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
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isDesktop, setIsDesktop] = useState(false);
  const autoRotateTimerRef = useRef<NodeJS.Timeout | null>(null);

  const itemsPerPage = 4; // Desktop: 4 items, Mobile: 2x2 = 4 items per "page"
  const mobileGridCols = 2;
  const mobileGridRows = 2;

  useEffect(() => {
    async function fetchListings() {
      try {
        // Try local API first
        let res = await fetch("/api/listings");
        if (!res.ok) {
          const prod = process.env.NEXT_PUBLIC_BASE_URL || "https://rentheavens.com";
          try {
            res = await fetch(`${prod}/api/listings`);
          } catch (e) {
            // ignore
          }
        }

        let items: any[] = [];
        if (res && res.ok) {
          const data = await res.json();
          items = Array.isArray(data) ? data : data.listings || [];
        } else {
          console.warn("Listings fetch failed on both local and prod endpoints.");
        }

        const popular = items.filter(
          (item: any) => item?.status === "APPROVED" && item?.isPopular === true
        );

        setListings(popular as Listing[]);
      } catch (err) {
        console.error("Error fetching listings:", err);
        // keep existing listings if any; avoid overwriting with empty array so live data isn't lost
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

  // Auto-rotate every 5 seconds
  useEffect(() => {
    if (listings.length === 0) return;

    const totalPages = Math.ceil(listings.length / itemsPerPage);
    if (totalPages <= 1) return; // No need to rotate if only 1 page

    autoRotateTimerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % totalPages);
    }, 5000);

    return () => {
      if (autoRotateTimerRef.current) {
        clearInterval(autoRotateTimerRef.current);
      }
    };
  }, [listings.length]);

  const handlePrevious = () => {
    const totalPages = Math.ceil(listings.length / itemsPerPage);
    setCurrentIndex((prev) => (prev - 1 + totalPages) % totalPages);
    // Reset auto-rotate timer when user clicks
    if (autoRotateTimerRef.current) {
      clearInterval(autoRotateTimerRef.current);
    }
  };

  const handleNext = () => {
    const totalPages = Math.ceil(listings.length / itemsPerPage);
    setCurrentIndex((prev) => (prev + 1) % totalPages);
    // Reset auto-rotate timer when user clicks
    if (autoRotateTimerRef.current) {
      clearInterval(autoRotateTimerRef.current);
    }
  };

  const startIdx = currentIndex * itemsPerPage;
  const visibleListings = listings.slice(startIdx, startIdx + itemsPerPage);

  const totalPages = Math.ceil(listings.length / itemsPerPage);
  const showArrows = totalPages > 1;

  if (loading)
    return <p className="text-center mt-8">Loading listings...</p>;

  if (!listings || listings.length === 0)
    return (
      <p className="text-center text-white-500 mt-8">
        No popular listings available right now.
      </p>
    );

  return (
    <section className="max-w-7xl mx-auto px-4 py-2">
      <h2 className="text-2xl font-bold text-white mb-8 text-center">
        Popular Listings
      </h2>

      {isDesktop ? (
        // 🖥️ Desktop: 4 items in a row with arrows
        <div className="relative">
          {/* Top arrow - optional, for consistency */}
          {showArrows && (
            <div className="flex justify-center gap-4 mb-4">
              <button
                onClick={handlePrevious}
                className="p-2 bg-purple-600 hover:bg-purple-700 text-white rounded-full transition-colors"
                aria-label="Previous"
              >
                <ChevronLeft size={24} />
              </button>
              <div className="flex gap-2 items-center">
                {Array.from({ length: totalPages }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-2 rounded-full transition-colors ${
                      idx === currentIndex ? "bg-purple-600 w-6" : "bg-gray-400 w-2"
                    }`}
                  />
                ))}
              </div>
              <button
                onClick={handleNext}
                className="p-2 bg-purple-600 hover:bg-purple-700 text-white rounded-full transition-colors"
                aria-label="Next"
              >
                <ChevronRight size={24} />
              </button>
            </div>
          )}

          {/* Grid of 4 items */}
          <div className="grid grid-cols-4 gap-6 items-stretch">
            {visibleListings.map((item) => (
              <div key={item.id} className="col-span-1 w-full h-full">
                <ListingCard listing={item} />
              </div>
            ))}
          </div>

          {/* Bottom indicators and arrows */}
          {showArrows && (
            <div className="flex justify-center gap-4 mt-6">
              <button
                onClick={handlePrevious}
                className="p-2 bg-purple-600 hover:bg-purple-700 text-white rounded-full transition-colors"
                aria-label="Previous"
              >
                <ChevronLeft size={24} />
              </button>
              <div className="flex gap-2 items-center">
                {Array.from({ length: totalPages }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-2 rounded-full transition-colors cursor-pointer ${
                      idx === currentIndex ? "bg-purple-600 w-6" : "bg-gray-400 w-2"
                    }`}
                    onClick={() => setCurrentIndex(idx)}
                  />
                ))}
              </div>
              <button
                onClick={handleNext}
                className="p-2 bg-purple-600 hover:bg-purple-700 text-white rounded-full transition-colors"
                aria-label="Next"
              >
                <ChevronRight size={24} />
              </button>
            </div>
          )}
        </div>
      ) : (
        // 📱 Mobile: 2x2 grid with arrows above and below
        <div className="relative">
          {/* Top arrow - above first row */}
          {showArrows && (
            <div className="flex justify-center mb-4">
              <button
                onClick={handlePrevious}
                className="p-2 bg-purple-600 hover:bg-purple-700 text-white rounded-full transition-colors"
                aria-label="Previous"
              >
                <ChevronLeft size={20} />
              </button>
            </div>
          )}

          {/* 2x2 Grid */}
          <div className="grid grid-cols-2 gap-3 px-2 auto-rows-fr items-stretch">
            {visibleListings.map((item) => (
              <div key={item.id} className="col-span-1 w-full h-full">
                <ListingCard listing={item} />
              </div>
            ))}
          </div>

          {/* Bottom arrow - below second row */}
          {showArrows && (
            <div className="flex justify-center items-center gap-2 mt-4">
              <button
                onClick={handlePrevious}
                className="p-2 bg-purple-600 hover:bg-purple-700 text-white rounded-full transition-colors"
                aria-label="Previous"
              >
                <ChevronLeft size={20} />
              </button>
              <div className="flex gap-2">
                {Array.from({ length: totalPages }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-2 rounded-full transition-colors cursor-pointer ${
                      idx === currentIndex ? "bg-purple-600 w-4" : "bg-gray-400 w-2"
                    }`}
                    onClick={() => setCurrentIndex(idx)}
                  />
                ))}
              </div>
              <button
                onClick={handleNext}
                className="p-2 bg-purple-600 hover:bg-purple-700 text-white rounded-full transition-colors"
                aria-label="Next"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
