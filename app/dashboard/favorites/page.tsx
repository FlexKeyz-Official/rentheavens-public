"use client";

import { useEffect, useState } from "react";
import ListingCard from "@/components/ListingCard";
import { HeartOff } from "lucide-react";

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetch('/api/favorites');
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        setFavorites(data.favorites || []);
      } catch (err) {
        console.error('Failed to load favorites', err);
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => { mounted = false };
  }, []);

  if (loading) return <div className="p-6">Loading...</div>;

  const hasFavorites = favorites.length > 0;

  return (
    <section className="w-full min-h-[60vh] bg-white rounded-xl shadow-lg p-6 overflow-y-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Favorites</h2>

      {!hasFavorites && (
        <div className="flex flex-col items-center justify-center h-64 text-gray-500">
          <HeartOff size={50} className="opacity-60" />
          <p className="mt-3 text-lg font-medium">No favorites yet</p>
          <p className="text-sm">Save listings you love and find them here later.</p>
        </div>
      )}

      {hasFavorites && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {favorites.map((f) => (
            <div key={f.id}>
              {/* ListingCard expects a `listing` prop similar to API shape */}
              {f.unit ? <ListingCard listing={f.unit} /> : null}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
