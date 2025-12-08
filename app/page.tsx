import Navbar from "../components/Navbar";
import SearchHero from "@/components/SearchHero";
import BackgroundSlideshow from "@/components/BackgroundSlideshow";
import PopularListings from "@/components/PopularListings";
import { Cat } from "lucide-react";
import Categories from "@/components/Categories";

export const metadata = {
  title: "RentHeavens | Home",
  description: "Explore and book the best rental properties globally.",
  openGraph: {
    title: "RentHeavens | Home",
    description: "Explore and book the best rental properties globally.",
    url: "https://www.rentheavens.com",
    images: [{ url: "/Student-banner.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "RentHeavens | Home",
    description: "Explore and book the best rental properties globally.",
    images: ["/Student-banner.png"],
  },
};


export default function HomePage() {
  return (
    <main className="min-h-screen relative">
      <BackgroundSlideshow />
      <div className="relative z-10">
        <Navbar />
        <SearchHero />
        <PopularListings />
        <Categories />
      </div>
    </main>
  );
}