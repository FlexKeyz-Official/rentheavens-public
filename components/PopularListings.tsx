import React from "react";
import ListingCard from "./ListingCard";

const listings = [
  {
    image: "https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg",
    title: "Furnished 1 Bedroom Apartment",
    price: "₵1,200 / month",
    location: "Accra Central"
  },
  {
    image: "https://images.pexels.com/photos/2102587/pexels-photo-2102587.jpeg",
    title: "Modern Studio with Balcony",
    price: "₵850 / month",
    location: "Kumasi"
  },
  {
    image: "https://images.pexels.com/photos/3935320/pexels-photo-3935320.jpeg",
    title: "Shared Hostel Room",
    price: "₵450 / month",
    location: "Legon Campus"
  },
  {
    image: "https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg",
    title: "Vacation Home near Beach",
    price: "₵2,000 / night",
    location: "Cape Coast"
  }
];

const PopularListings = () => {
  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        
        <h2 className="text-4xl font-bold text-white mb-2">Popular Listings</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
          {listings.map((item, index) => (
            <ListingCard key={index} {...item} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default PopularListings;
