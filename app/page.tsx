import Navbar from "@/components/Navbar";
import SearchHero from "@/components/SearchHero";
import BackgroundSlideshow from "@/components/BackgroundSlideshow";
import PopularListings from "@/components/PopularListings";

export default function HomePage() {
  return (
    <main className="min-h-screen relative">
      <BackgroundSlideshow />
      <div className="relative z-10">
        <Navbar />
        <SearchHero />
        <PopularListings />
      </div>
    </main>
  );
}
