"use client";

import Image from "next/image";
import { Listing } from "./PopularListings";

const ListingCard = ({ listing }: { listing: Listing }) => {
  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 cursor-pointer w-[300px]">
      {/* Image section */}
      <div className="relative h-48 w-full">
        <Image
          src={listing.image}
          alt={listing.title}
          fill
          className="object-cover"
        />

        {/* Price Badge */}
        <div className="absolute bottom-2 left-2 bg-black/70 text-white text-sm font-semibold py-1 px-3 rounded-full">
          GHS {listing.price}
        </div>
      </div>

      {/* Details */}
      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-1">
          {listing.title}
        </h3>
        <p className="text-gray-500 text-sm">{listing.location}</p>
      </div>
    </div>
  );
};

export default ListingCard;
