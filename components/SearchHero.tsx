// Modernized SearchHero with ONLY updated search bar, inputs, and buttons
// Hero background stays unchanged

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

  useEffect(() => {
    const controller = new AbortController();
    const t = setTimeout(async () => {
      try {
        const params = new URLSearchParams();
        if (keyword.trim()) params.set("q", keyword.trim());
        if (country) params.set("country", country);
        if (city) params.set("city", city);
        if (category) params.set("category", category);
        if (minPrice) params.set("minPrice", minPrice);
        if (maxPrice) params.set("maxPrice", maxPrice);

        if (!params.toString()) {
          setSuggestions([]);
          return;
        }

        setSuggesting(true);
        const res = await fetch(`/api/listings?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return setSuggestions([]);

        const d = await res.json();
        setSuggestions((d.listings || []).slice(0, 6));
      } catch (e) {
        if ((e as any).name === "AbortError") return;
      } finally {
        setSuggesting(false);
      }
    }, 300);

    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [keyword, country, city, category, minPrice, maxPrice]);

  useEffect(() => {
    let mounted = true;

    async function loadLocations() {
      try {
        const res = await fetch("/api/locations");
        if (!res.ok) return;
        const data = await res.json();
        if (mounted) setLocations(Array.isArray(data) ? data : data.locations || []);
      } catch {}
    }

    async function loadCats() {
      try {
        const res = await fetch("/api/categories");
        if (!res.ok) return;
        const d = await res.json();
        if (mounted) setCategories((d.categories || []).map((c: any) => c.name));
      } catch {}
    }

    loadLocations();
    loadCats();

    return () => {
      mounted = false;
    };
  }, []);

  const countries = useMemo(
    () => Array.from(new Set(locations.map((l) => l.country))).sort(),
    [locations]
  );

  const regions = useMemo(
    () =>
      Array.from(
        new Set(
          locations
            .filter((l) => (country ? l.country === country : true))
            .map((l) => l.city)
        )
      ).sort(),
    [locations, country]
  );

  const cities = useMemo(
    () =>
      Array.from(
        new Set(
          locations
            .filter(
              (l) =>
                (!country || l.country === country) &&
                (!region || l.city === region)
            )
            .map((l) => l.city)
        )
      ).sort(),
    [locations, country, region]
  );

  const towns = useMemo(
    () =>
      Array.from(
        new Set(
          locations
            .filter(
              (l) =>
                (!country || l.country === country) &&
                (!region || l.city === region) &&
                (!city || l.city === city)
            )
            .map((l) => l.town)
        )
      ).sort(),
    [locations, country, region, city]
  );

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
    <section className="pt-4 pb-5 px-4 text-center text-white md:pt-10 md:pb-5">
      <h1 className="text-3xl font-bold drop-shadow-lg sm:text-4xl">
        Find your perfect space
      </h1>

      <p className="mt-2 text-base sm:text-lg opacity-90">
        Smart searching, beautiful living
      </p>

      {/* SEARCH BAR — glass update ONLY here */}
      <div
        className="
          mt-6 md:mt-8 max-w-3xl mx-auto 
          bg-white/20 backdrop-blur-2xl 
          p-3 md:p-4 rounded-2xl md:rounded-full 
          shadow-xl border border-white/30
          flex flex-col md:flex-row items-stretch md:items-center 
          gap-3 md:gap-4
        "
      >
        {/* Search Input */}
        <div
          className="
            flex items-center gap-3 flex-1
            bg-white/30 backdrop-blur-2xl
            px-4 py-2
            rounded-2xl md:rounded-full
            border border-white/20
            shadow-lg
          "
        >
          <button
            onClick={() => setShowLocation(!showLocation)}
            className="
              text-pink-600 hover:text-pink-800 transition
              bg-white/20 backdrop-blur-xl
              p-2 rounded-xl
              border border-white/10 shadow-sm
            "
          >
            <MapPin size={22} />
          </button>

          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search homes by name or keyword"
            className="
              flex-1 text-black placeholder-black/40 
              outline-none text-sm md:text-base 
              bg-transparent
            "
          />
        </div>

        {/* Suggestions */}
        {suggestions.length > 0 && (
          <div className="absolute left-4 right-4 top-[72px] bg-white rounded-xl shadow-lg z-20 p-2 max-h-72 overflow-auto">
            {suggestions.map((s) => (
              <div key={s.id} className="p-2 border-b last:border-b-0">
                <a href={`/listings/${s.id}`} className="block text-sm text-gray-800">
                  {s.title}
                </a>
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
              className="
                bg-white/30 backdrop-blur-xl
                px-4 py-2 rounded-xl md:rounded-full
                hover:bg-white/40
                text-xs sm:text-sm text-pink-700 transition
                border border-white/20 shadow
              "
            >
              Price
            </button>

            {/* Price dropdown */}
            {showPrice && (
              <div className="w-full mt-3 bg-white rounded-lg shadow p-3 text-gray-800 z-20 sm:absolute sm:right-0 sm:mt-0 sm:w-64">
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
                <div className="mt-3 flex justify-end">
                  <button
                    onClick={() => setShowPrice(false)}
                    className="px-3 py-1 rounded bg-gray-100 text-sm"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Category dropdown */}
          <div className="hidden md:block">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="
                px-4 py-2 rounded-xl 
                bg-white/30 backdrop-blur-xl border border-white/20
                text-gray-800 text-sm shadow
              "
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Search button */}
          <button
            onClick={handleSearch}
            className="
              px-5 py-2 rounded-xl
              bg-pink-600 hover:bg-pink-700 
              text-white font-medium shadow-lg
            "
          >
            Search
          </button>
        </div>

        {/* Location dropdown */}
        {showLocation && (
          <div className="absolute left-4 right-4 top-[160px] z-30">
            <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-lg border p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-sm text-gray-800">
              <div>
                <div className="font-semibold mb-2">Country</div>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full border p-2 rounded"
                >
                  <option value="">Any</option>
                  {countries.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="font-semibold mb-2">Region</div>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full border p-2 rounded"
                >
                  <option value="">Any</option>
                  {regions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="font-semibold mb-2">City</div>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full border p-2 rounded"
                >
                  <option value="">Any</option>
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="font-semibold mb-2">Town</div>
                <select
                  value={town}
                  onChange={(e) => setTown(e.target.value)}
                  className="w-full border p-2 rounded"
                >
                  <option value="">Any</option>
                  {towns.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4 flex justify-end mt-2">
                <button
                  onClick={() => setShowLocation(false)}
                  className="px-4 py-2 rounded bg-gray-100"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
