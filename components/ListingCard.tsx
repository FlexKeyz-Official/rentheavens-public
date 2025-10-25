import React from "react";

interface ListingCardProps {
  image: string;
  title: string;
  price: string;
  location: string;
}

const ListingCard: React.FC<ListingCardProps> = ({ image, title, price, location }) => {
  return (
    <div className="relative group rounded-xl overflow-hidden shadow-lg cursor-pointer">
      <img 
        src={image} 
        alt={title} 
        className="w-full h-64 object-cover transition-transform duration-500 group-hover:scale-105"
      />

      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent p-4">
        <p className="text-white text-lg font-semibold">{price}</p>
        <p className="text-white/90 text-sm">{title}</p>
      </div>

      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100
      transition-opacity duration-500 flex items-center justify-center">
        <span className="text-white text-sm bg-black/50
        px-3 py-1 rounded-full">{location}</span>
      </div>
    </div>
  );
};

export default ListingCard;
