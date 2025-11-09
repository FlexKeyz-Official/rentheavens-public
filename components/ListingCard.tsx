"use client";

import Image from "next/image";

import Link from "next/link";

type Listing = {
  id: string;
  image?: string;
  images?: string[];
  title: string;
  price: number | string;
  location?: string;
};

const ListingCard = ({ listing }: { listing: Listing }) => {
  return (
    <Link href={`/listings/${listing.id}`} className="block">
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 cursor-pointer w-[300px]">
        {/* Image section */}
        <div className="relative h-48 w-full">
          {/* If multiple images exist, show a small collage; otherwise show single image */}
          {listing.images && listing.images.length > 1 ? (
            <div className="grid grid-cols-3 gap-0 h-full w-full">
              {listing.images.slice(0, 3).map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} alt={`${listing.title} ${i + 1}`} className={`w-full h-full object-cover ${i === 0 ? "col-span-2 row-span-2" : ""}`} />
              ))}
            </div>
          ) : (
            <Image
              src={listing.image || "/placeholder.jpg"}
              alt={listing.title}
              fill
              className="object-cover"
            />
          )}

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
    </Link>
  );
};

export default ListingCard;
