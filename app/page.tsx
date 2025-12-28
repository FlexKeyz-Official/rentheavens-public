import Navbar from "../components/Navbar";
import SearchHero from "@/components/SearchHero";
import BackgroundSlideshow from "@/components/BackgroundSlideshow";
import PopularListings from "@/components/PopularListings";
import { Cat } from "lucide-react";
import Categories from "@/components/Categories";
import ReferralCapture from "@/components/ReferralCapture";

export const metadata = {
  title: "Rent Houses & Rooms in Ghana | RentHeavens – Affordable Rentals",
  description: "Find verified houses, rooms, hostels and apartments for rent across Ghana. Browse affordable rentals, secure bookings, and trusted landlords on RentHeavens.",

  alternates: {
    canonical: "/",
  },

  openGraph: {
    title: "RentHeavens | Home",
    description: "Explore and book the best rental properties globally.",
    url: "https://rentheavens.com",
    images: [{ url: "/Home.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "RentHeavens | Home",
    description: "Explore and book the best rental properties globally.",
    images: ["Home.png"],
  },
};


export default function HomePage() {
  return (
    <main className="min-h-screen relative">
      <BackgroundSlideshow />
      <ReferralCapture />
      <div className="relative z-10">
        <Navbar />
        <SearchHero />
        <PopularListings />
        <Categories />
      </div>
    </main>
  );
}