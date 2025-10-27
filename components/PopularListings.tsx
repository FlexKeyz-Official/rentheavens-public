import React from "react";
import ListingCard from "./ListingCard";

export interface Listing {
  id: number;
  image: string;
  title: string;
  price: number;
  location: string;
}

const listings: Listing[] = [
  {
    id: 1,
    image: "https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg",
    title: "Furnished 1 Bedroom Apartment",
    price: 1200,
    location: "Accra Central",
  },
  {
    id: 2,
    image: "https://images.pexels.com/photos/2102587/pexels-photo-2102587.jpeg",
    title: "Modern Studio with Balcony",
    price: 850,
    location: "Kumasi",
  },
  {
    id: 3,
    image: "https://images.pexels.com/photos/3935320/pexels-photo-3935320.jpeg",
    title: "Shared Hostel Room",
    price: 450,
    location: "Legon Campus",
  },
  {
    id: 4,
    image: "https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg",
    title: "Vacation Home near Beach",
    price: 2000,
    location: "Cape Coast",
  },
];

const PopularListings = () => {
  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        <h2 className="text-4xl font-bold text-white mb-1">
          Popular Listings
        </h2>
        <p className="text-gray-300 text-sm">
          Top renting choices across Ghana
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-8 justify-items-center">
          {listings.map((item) => (
            <ListingCard key={item.id} listing={item} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default PopularListings;
