"use client";

import { HeartOff } from "lucide-react";
import Image from "next/image";

const favoriteListings = [
  {
    id: 1,
    title: "Luxury Studio Apartment",
    location: "Airport Residential, Accra",
    price: 1800,
    image: "https://images.pexels.com/photos/2102587/pexels-photo-2102587.jpeg",
  },
  {
    id: 2,
    title: "Beachfront Room",
    location: "Cape Coast",
    price: 950,
    image: "https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg",
  },
];

export default function FavoritesPage() {
  const hasFavorites = favoriteListings.length > 0;

  return (
    <section className="w-full h-[85vh] bg-white rounded-xl shadow-lg p-6 overflow-y-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Favorites</h2>

      {!hasFavorites && (
        <div className="flex flex-col items-center justify-center h-full text-gray-500">
          <HeartOff size={50} className="opacity-60" />
          <p className="mt-3 text-lg font-medium">No favorites yet</p>
          <p className="text-sm">
            Save listings you love and find them here later.
          </p>
        </div>
      )}

      {hasFavorites && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {favoriteListings.map((item) => (
            <div
              key={item.id}
              className="bg-gray-50 rounded-xl shadow hover:shadow-md transition group overflow-hidden"
            >
              <div className="relative w-full h-44">
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  className="object-cover rounded-t-xl group-hover:scale-105 transition"
                />
              </div>

              <div className="p-4">
                <h3 className="font-semibold text-gray-800 truncate">
                  {item.title}
                </h3>
                <p className="text-sm text-gray-600">{item.location}</p>

                <div className="flex justify-between items-center mt-3">
                  <p className="font-bold text-purple-600">${item.price}/mo</p>

                  <button className="text-red-500 hover:text-red-600 transition">
                    <HeartOff size={20} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
