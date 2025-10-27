"use client";
import Link from "next/link";

const categories = [
  {
    name: "Apartments",
    img: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688",
    href: "/listings?category=apartments",
  },
  {
    name: "Hostels",
    img: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267",
    href: "/listings?category=hostels",
  },
  {
    name: "Vacation Homes",
    img: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85",
    href: "/listings?category=vacation",
  },
  {
    name: "Commercial Spaces",
    img: "https://images.unsplash.com/photo-1508804185872-d7badad00f7d",
    href: "/listings?category=commercial",
  },
];

export default function Categories() {
  return (
    <section className="relative z-10 max-w-7xl mx-auto mt-20 px-6 pb-20">
      <h2 className="text-3xl md:text-4xl font-bold text-white mb-8">
        Explore by Category
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {categories.map((cat) => (
          <Link key={cat.name} href={cat.href}>
            <div className="group relative h-40 rounded-xl overflow-hidden shadow-lg cursor-pointer">
              <img
                src={cat.img}
                alt={cat.name}
                className="absolute w-full h-full object-cover group-hover:scale-110 transition duration-500"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t 
                from-black/70 via-black/20 to-transparent"
              />
              <div className="absolute bottom-3 left-3 text-white font-semibold text-lg">
                {cat.name}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
