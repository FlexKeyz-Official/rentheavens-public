"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Category = {
  id: string;
  name: string;
  description?: string | null;
  image?: string;
  images?: string[];
};

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCategories() {
      try {
        // Try local API first
        let res = await fetch("/api/categories");
        if (!res.ok) {
          // Fallback to production API (use NEXT_PUBLIC_BASE_URL if set)
          const prod = process.env.NEXT_PUBLIC_BASE_URL || "https://rentheavens.com";
          try {
            res = await fetch(`${prod}/api/categories`);
          } catch (e) {
            // ignore
          }
        }

        if (res && res.ok) {
          const data = await res.json();
          if (data?.categories) setCategories(data.categories || []);
        } else {
          console.warn("Categories fetch failed on both local and prod endpoints.");
        }
      } catch (err) {
        console.error("Failed to load categories:", err);
        // keep existing categories if any; do not overwrite with empty array to avoid losing live data
      } finally {
        setLoading(false);
      }
    }

    fetchCategories();
  }, []);

  if (loading) return <p className="text-white mt-20 text-center">Loading...</p>;

  if (categories.length === 0)
    return <p className="text-white mt-20 text-center">No categories available.</p>;

  return (
    <section className="relative z-10 max-w-7xl mx-auto mt-4 px-6 pb-20">
      <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Explore by Category</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {categories.map((cat) => (
          <Link
            href={`/categories/${cat.id}`}
            key={cat.id}
            className="block bg-white/5 p-4 rounded-lg shadow-sm hover:bg-white/10 transition-all duration-200 transform hover:scale-105"
          >
            {cat.image && (
              <div className="w-full h-32 mb-4 rounded-lg overflow-hidden bg-black/20">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover transform transition-transform duration-500 hover:scale-110"
                  onError={(e) => {
                    console.warn(`Failed to load category image: ${cat.image}`);
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
            )}
            <h3 className="text-white font-semibold text-lg">{cat.name}</h3>
            {cat.description && (
              <p className="text-gray-200 text-sm mt-2">{cat.description}</p>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}
