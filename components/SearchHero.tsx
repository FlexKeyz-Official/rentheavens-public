"use client";

import { useEffect, useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { useRouter } from "next/navigation";

type LocationObj = { country: string; city: string; town: string };

export default function SearchHero() {
  const [showLocation, setShowLocation] = useState(false);
  const [locations, setLocations] = useState<LocationObj[]>([]);

  const [keyword, setKeyword] = useState("");
  const [country, setCountry] = useState("");
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [town, setTown] = useState("");

  const [showPrice, setShowPrice] = useState(false);
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState("");

  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [suggesting, setSuggesting] = useState(false);

  const router = useRouter();

  // suggestions: debounce and fetch matching listings
  useEffect(() => {
    const controller = new AbortController();
    const t = setTimeout(async () => {
      try {
        const params = new URLSearchParams();
        if (keyword.trim()) params.set('q', keyword.trim());
        if (country) params.set('country', country);
        if (city) params.set('city', city);
        if (category) params.set('category', category);
        if (minPrice) params.set('minPrice', minPrice);
        if (maxPrice) params.set('maxPrice', maxPrice);
        if (!params.toString()) { setSuggestions([]); return; }
        setSuggesting(true);
        const res = await fetch(`/api/listings?${params.toString()}`, { signal: controller.signal });
        if (!res.ok) { setSuggestions([]); return; }
        const d = await res.json();
        setSuggestions((d.listings || []).slice(0, 6));
      } catch (e) {
        if ((e as any).name === 'AbortError') return;
        console.error('suggest fetch error', e);
      } finally {
        setSuggesting(false);
      }
    }, 300);

    return () => { clearTimeout(t); controller.abort(); };
  }, [keyword, country, city, category, minPrice, maxPrice]);

  useEffect(() => {
    let mounted = true;
    async function loadLocations() {
      try {
        const res = await fetch("/api/locations");
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        setLocations(Array.isArray(data) ? data : data.locations || []);
      } catch (e) {
        // ignore
      }
    }
    loadLocations();
    // load categories
    (async function loadCats() {
      try {
        const res = await fetch('/api/categories');
        if (!res.ok) return;
        const d = await res.json();
        if (!mounted) return;
        setCategories((d.categories || []).map((c: any) => c.name));
      } catch (e) {
        // ignore
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // derived lists
  const countries = useMemo(() => Array.from(new Set(locations.map((l) => l.country))).sort(), [locations]);
  const regions = useMemo(() => Array.from(new Set(locations.filter((l) => (country ? l.country === country : true)).map((l) => l.city))).sort(), [locations, country]);
  const cities = useMemo(() => Array.from(new Set(locations.filter((l) => (country ? l.country === country : true) && (region ? l.city === region : true)).map((l) => l.city))).sort(), [locations, country, region]);
  const towns = useMemo(() => Array.from(new Set(locations.filter((l) => (country ? l.country === country : true) && (region ? l.city === region : true) && (city ? l.city === city : true)).map((l) => l.town))).sort(), [locations, country, region, city]);

  function handleSearch() {
    const params = new URLSearchParams();
    if (keyword.trim()) params.set("q", keyword.trim());
    if (country) params.set("country", country);
    if (region) params.set("region", region);
    if (city) params.set("city", city);
    if (town) params.set("town", town);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);

    router.push(`/listings?${params.toString()}`);
  }

  return (
    <section className="pt-12 pb-10 px-4 text-center text-white md:pt-16 md:pb-16">
      <h1 className="text-3xl font-bold drop-shadow-lg sm:text-4xl">Find your perfect space</h1>

      <p className="mt-2 text-base sm:text-lg opacity-90">Smart searching, beautiful living</p>

      {/* Search Container */}
      <div className="mt-6 md:mt-8 max-w-3xl mx-auto bg-white p-3 md:p-4 rounded-2xl md:rounded-full shadow-xl flex flex-col md:flex-row items-stretch md:items-center gap-3 md:gap-4">

        {/* Search Input */}
        <div className="flex items-center gap-3 flex-1">
          <button onClick={() => setShowLocation(!showLocation)} className="text-gray-700 hover:text-black transition">
            <MapPin size={22} />
          </button>

          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search homes by name or keyword"
            className="flex-1 text-black placeholder-gray-500 outline-none text-sm md:text-base"
          />
        </div>

        {/* inline suggestions */}
        {suggestions.length > 0 && (
          <div className="absolute left-4 right-4 top-[72px] bg-white rounded-xl shadow-lg z-20 p-2 max-h-72 overflow-auto">
            {suggestions.map((s) => (
              <div key={s.id} className="p-2 border-b last:border-b-0">
                <a href={`/listings/${s.id}`} className="block text-sm text-gray-800">{s.title}</a>
                <div className="text-xs text-gray-500">{s.location}</div>
              </div>
            ))}
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-2 items-center relative">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowPrice((s) => !s)}
              className="flex-1 md:flex-none bg-gray-200 px-4 py-2 rounded-xl md:rounded-full hover:bg-gray-300 text-xs sm:text-sm text-gray-600 transition"
            >
              Price Range
            </button>

            {showPrice && (
              <div className="absolute right-0 mt-2 w-64 bg-white border rounded-lg shadow p-3 text-black z-20">
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="Min"
                    className="w-1/2 border p-2 rounded"
                  />
                  <input
                    type="number"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="Max"
                    className="w-1/2 border p-2 rounded"
                  />
                </div>
                <div className="mt-2 text-right">
                  <button onClick={() => { setMinPrice(""); setMaxPrice(""); }} className="text-sm text-gray-600 mr-2">Clear</button>
                </div>
              </div>
            )}
          </div>

          {/* Category selector - small and inline */}
          <div className="hidden md:block">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-gray-200 px-3 py-2 rounded-xl text-sm">
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <button
            onClick={handleSearch}
            className="flex-1 md:flex-none bg-purple-600 hover:bg-purple-700 text-white rounded-xl md:rounded-full px-6 py-2 font-medium text-sm md:text-base transition"
          >
            Search
          </button>
        </div>
      </div>

      {/* Location Dropdown */}
      {showLocation && (
        <div className="w-full max-w-3xl mx-auto mt-3 bg-white shadow-xl rounded-2xl p-4 text-left text-black animate-fade-slide">
          <p className="text-sm font-semibold mb-3">Select location</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select value={country} onChange={(e) => { setCountry(e.target.value); setRegion(""); setCity(""); setTown(""); }} className="border p-3 rounded-lg focus:ring-2 focus:ring-purple-500">
              <option value="">Select Country</option>
              {countries.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select value={region} onChange={(e) => { setRegion(e.target.value); setCity(""); setTown(""); }} className="border p-3 rounded-lg focus:ring-2 focus:ring-purple-500">
              <option value="">Select State/Region</option>
              {regions.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>

            <select value={city} onChange={(e) => { setCity(e.target.value); setTown(""); }} className="border p-3 rounded-lg focus:ring-2 focus:ring-purple-500">
              <option value="">Select City</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select value={town} onChange={(e) => setTown(e.target.value)} className="border p-3 rounded-lg focus:ring-2 focus:ring-purple-500">
              <option value="">Select Town</option>
              {towns.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>
      )}
    </section>
  );
}
