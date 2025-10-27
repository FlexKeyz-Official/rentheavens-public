"use client";

import { MapPin, Filter } from "lucide-react";

const FilterBar = () => {
  return (
    <div className="bg-white rounded-lg shadow-md p-4 mt-6 flex flex-wrap items-center gap-4">
      
      {/* Location input */}
      <div className="flex items-center gap-2 bg-gray-100 px-3 py-2 rounded-md w-full sm:w-auto">
        <MapPin className="text-gray-600" size={18} />
        <input
          type="text"
          placeholder="Location"
          className="bg-transparent outline-none text-gray-700"
        />
      </div>

      {/* Category */}
      <select className="bg-gray-100 px-3 py-2 rounded-md outline-none text-gray-700 w-full sm:w-auto">
        <option value="">Category</option>
        <option value="apartment">Apartment</option>
        <option value="studio">Studio</option>
        <option value="hostel">Hostel</option>
        <option value="vacation">Vacation Home</option>
      </select>

      {/* Price filter */}
      <select className="bg-gray-100 px-3 py-2 rounded-md outline-none text-gray-700 w-full sm:w-auto">
        <option value="">Price Range</option>
        <option value="100-500">GHS 100 - 500</option>
        <option value="500-1500">GHS 500 - 1500</option>
        <option value="1500+">GHS 1500+</option>
      </select>

      <button className="ml-auto bg-blue-500 px-4 py-2 text-white rounded-md hover:bg-blue-600 transition">
        <Filter size={18} className="inline mr-1" />
        Apply
      </button>
    </div>
  );
};

export default FilterBar;
