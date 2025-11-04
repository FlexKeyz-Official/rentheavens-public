"use client";

import ListingCard from "./ListingCard";

type Listing = {
  id: string;
  image: string;
  title: string;
  price: number;
  location: string;
};

const listings: Listing[] = [
  {
    id: "1",
    image: "https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg",
    title: "Furnished 1 Bedroom Apartment",
    price: 1200,
    location: "Accra Central",
  },
  {
    id: "2",
    image: "https://images.pexels.com/photos/2102587/pexels-photo-2102587.jpeg",
    title: "Modern Studio with Balcony",
    price: 850,
    location: "Kumasi",
  },
  {
    id: "3",
    image: "https://images.pexels.com/photos/3935320/pexels-photo-3935320.jpeg",
    title: "Shared Hostel Room",
    price: 450,
    location: "Legon Campus",
  },
  {
    id: "4",
    image: "https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg",
    title: "Vacation Home near Beach",
    price: 2000,
    location: "Cape Coast",
  },
];

const ListingGrid = () => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-10 pb-20">
      {listings.map((item) => (
        <ListingCard key={item.id} listing={item} />
      ))}
    </div>
  );
};

export default ListingGrid;
