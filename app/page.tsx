import Navbar from "../components/Navbar";
import SearchHero from "@/components/SearchHero";
import BackgroundSlideshow from "@/components/BackgroundSlideshow";
import PopularListings from "@/components/PopularListings";
import { Cat } from "lucide-react";
import Categories from "@/components/Categories";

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