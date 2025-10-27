"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";

export default function SearchHero() {
  const [showLocation, setShowLocation] = useState(false);

  return (
    <section className="pt-20 pb-10 px-4 text-center text-white md:pt-28 md:pb-16">
      <h1 className="text-3xl font-bold drop-shadow-lg sm:text-4xl">
        Find your perfect space
      </h1>

      <p className="mt-2 text-base sm:text-lg opacity-90">
        Smart searching, beautiful living
      </p>

      {/* Search Container */}
      <div className="mt-6 md:mt-8 max-w-3xl mx-auto bg-white p-3 md:p-4 rounded-2xl md:rounded-full shadow-xl flex flex-col md:flex-row items-stretch md:items-center gap-3 md:gap-4">

        {/* Search Input */}
        <div className="flex items-center gap-3 flex-1">
          <button
            onClick={() => setShowLocation(!showLocation)}
            className="text-gray-700 hover:text-black transition"
          >
            <MapPin size={22} />
          </button>

          <input
            type="text"
            placeholder="Search homes by name or keyword"
            className="flex-1 text-black placeholder-gray-500 outline-none text-sm md:text-base"
          />
        </div>

        {/* Buttons */}
        <div className="flex gap-2">
          <button className="flex-1 md:flex-none bg-gray-200 px-4 py-2 rounded-xl md:rounded-full hover:bg-gray-300 text-xs sm:text-sm text-gray-600 transition">
            Price Range
          </button>

          <button className="flex-1 md:flex-none bg-purple-600 hover:bg-purple-700 text-white rounded-xl md:rounded-full px-6 py-2 font-medium text-sm md:text-base transition">
            Search
          </button>
        </div>
      </div>

      {/* Location Dropdown */}
      {showLocation && (
        <div className="w-full max-w-3xl mx-auto mt-3 bg-white shadow-xl rounded-2xl p-4 text-left text-black animate-fade-slide">
          <p className="text-sm font-semibold mb-3">Select location</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select className="border p-3 rounded-lg focus:ring-2 focus:ring-purple-500">
              <option value="">Select Country</option>
              <option>Ghana</option>
              <option>Nigeria</option>
              <option>South Africa</option>
            </select>

            <select className="border p-3 rounded-lg focus:ring-2 focus:ring-purple-500">
              <option value="">Select State/Region</option>
            </select>

            <select className="border p-3 rounded-lg focus:ring-2 focus:ring-purple-500">
              <option value="">Select City</option>
            </select>

            <select className="border p-3 rounded-lg focus:ring-2 focus:ring-purple-500">
              <option value="">Select Town</option>
            </select>
          </div>
        </div>
      )}
    </section>
  );
}
