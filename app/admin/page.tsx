"use client";

import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";
import { useEffect, useRef, useState } from "react";

type Location = {
  country: string;
  city: string;
  town: string;
};

export default function DashboardAdminPage() {
  const [showCreateListing, setShowCreateListing] = useState(false);
  const [selectedPreviews, setSelectedPreviews] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const imagesInputRef = useRef<HTMLInputElement | null>(null);
  const [showCreateCategory, setShowCreateCategory] = useState(false);
  const [showMarkPopular, setShowMarkPopular] = useState(false);
  const [showAddLocation, setShowAddLocation] = useState(false);

  // locations drives the cascading selects; initially fetched from the backend
  const [locations, setLocations] = useState<Location[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [popularSearch, setPopularSearch] = useState("");
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);

  // cascaded selects state for the listing form
  const [selCountry, setSelCountry] = useState("");
  const [selCity, setSelCity] = useState("");
  const [selTown, setSelTown] = useState("");
  const [pricePeriod, setPricePeriod] = useState("PER_MONTH");
  const [availabilityCount, setAvailabilityCount] = useState<number>(1);
  const [selCategory, setSelCategory] = useState<string | null>(null);
  const [mapUrl, setMapUrl] = useState<string>("");
  const [owners, setOwners] = useState<{ id: string; email: string; role: string }[]>([]);
  const [createAmenities, setCreateAmenities] = useState<string[]>([]);
  const [amenityInput, setAmenityInput] = useState("");

  // load existing locations on mount
  useEffect(() => {
    async function loadLocations() {
      try {
        const res = await fetch("/api/locations");
        if (!res.ok) {
          // If endpoint doesn't exist, just keep empty array (you can seed manually)
          console.warn("No /api/locations route or failed to load; using local locations only.");
          return;
        }
        const data = await res.json();
        // Expect data.locations or array directly
        const items: Location[] = Array.isArray(data) ? data : data.locations || [];
        setLocations(items);
      } catch (err) {
        console.error("Failed to fetch locations:", err);
      }
    }
    loadLocations();
  }, []);

  // load categories for admin create form
  useEffect(() => {
    (async function loadCategories() {
      try {
        const res = await fetch('/api/categories');
        if (!res.ok) return;
        const data = await res.json();
        setCategories(data.categories || []);
      } catch (e) {
        console.error('Failed to load categories', e);
      }
    })();
    // load owners for create form (admins + landlords)
    (async () => {
      try {
        const r = await fetch('/api/admin/users');
        if (!r.ok) return;
        const d = await r.json();
        const filtered = (d.users || []).filter((u: any) => u.role === 'LANDLORD' || u.role === 'ADMIN');
        setOwners(filtered.map((u: any) => ({ id: u.id, email: u.email, role: u.role })));
      } catch (e) {
        console.warn('Failed to load owners for create form', e);
      }
    })();
  }, []);

  // fetch listings for mark popular modal when opened
  useEffect(() => {
    if (showMarkPopular) {
      fetch("/api/listings")
        .then((res) => res.json())
        .then((data) => setListings(data.listings || []))
        .catch((err) => console.error("Failed to fetch listings:", err));
    }
  }, [showMarkPopular]);

  // helper: derive unique countries
  const uniqueCountries = Array.from(new Set(locations.map((l) => l.country))).sort();

  // helper: unique cities for selected country
  const uniqueCities = selCountry
    ? Array.from(
        new Set(
          locations
            .filter((l) => l.country === selCountry)
            .map((l) => l.city)
        )
      ).sort()
    : [];

  // helper: unique towns for selected country + city
  const uniqueTowns = selCountry && selCity
    ? Array.from(
        new Set(
          locations
            .filter((l) => l.country === selCountry && l.city === selCity)
            .map((l) => l.town)
        )
      ).sort()
    : [];

  async function handleCreateListing(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      const form = e.currentTarget;

  const title = ((form.elements.namedItem("title") as HTMLInputElement)?.value || "").trim();
  const priceRaw = (form.elements.namedItem("price") as HTMLInputElement)?.value || "";

      if (!title || !selCountry || !selCity || !selTown) {
        alert("Title and full location (country, city, town) are required");
        return;
      }

      const price = parseFloat(priceRaw as string);
      if (isNaN(price) || price <= 0) {
        alert("Please enter a valid price greater than 0");
        return;
      }

      // Build form data manually so we control image ordering (first file = primary)
      const fd = new FormData();
      fd.append("title", title);
      fd.append("price", String(price));
      // owner field left for compatibility but server uses token to set userId
  const ownerVal = (form.elements.namedItem("owner") as HTMLInputElement)?.value;
  if (ownerVal) fd.append("owner", ownerVal);
  fd.append("location", `${selCountry},${selCity},${selTown}`);
  fd.append("country", selCountry);
  fd.append("city", selCity);
  fd.append("town", selTown);
  fd.append("pricePeriod", pricePeriod);
  fd.append("availabilityCount", String(availabilityCount));
      // Description (about this property)
  const descVal = (form.elements.namedItem("description") as HTMLTextAreaElement | null)?.value;
  if (typeof descVal === 'string' && descVal.trim() !== '') fd.append('description', descVal.trim());
  if (createAmenities && createAmenities.length > 0) {
    fd.append('amenities', JSON.stringify(createAmenities));
  }
  const workingDaysVal = (form.elements.namedItem("workingDays") as HTMLInputElement)?.value;
  const workingHoursVal = (form.elements.namedItem("workingHours") as HTMLInputElement)?.value;
  if (workingDaysVal) fd.append("workingDays", workingDaysVal);
  if (workingHoursVal) fd.append("workingHours", workingHoursVal);

      // Append images in the exact order the admin selected them so first is primary
      if (selectedFiles && selectedFiles.length > 0) {
        for (const file of selectedFiles.slice(0, 10)) {
          fd.append("images", file);
        }
      }

      if (selCategory) {
        fd.append('categoryId', selCategory);
      }
      if (mapUrl) fd.append('mapUrl', mapUrl);

      const clientToken =
        typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = {};
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch("/api/listings/create", {
        method: "POST",
        headers,
        credentials: "include",
        body: fd,
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        alert("Listing created successfully!");
        setShowCreateListing(false);
        // clear selected previews/files
        setSelectedPreviews([]);
        setSelectedFiles([]);
        if (imagesInputRef.current) imagesInputRef.current.value = "";
        window.location.reload();
      } else {
        alert(data?.error || "Failed to create listing");
      }
    } catch (err) {
      console.error("Create listing error:", err);
      alert(err instanceof Error ? err.message : "Failed to create listing");
    }
  }

  async function handleCreateCategory(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      const form = e.currentTarget;
      const formData = new FormData(form);
      const name = (formData.get("name") as string | null)?.trim() || "";

      if (!name) {
        alert("Category name is required");
        return;
      }

      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = {};
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch("/api/categories", {
        method: "POST",
        credentials: "include",
        headers,
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        alert("Category created successfully!");
        setShowCreateCategory(false);
        window.location.reload();
      } else {
        alert(data?.error || "Failed to create category");
      }
    } catch (err) {
      console.error("Create category error:", err);
      alert(err instanceof Error ? err.message : "Failed to create category");
    }
  }

  async function markAsPopular(id: string) {
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch(`/api/admin/listings/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers,
        body: JSON.stringify({ isPopular: true }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        alert("Listing marked as popular!");
        setShowMarkPopular(false);
        window.location.reload();
      } else {
        alert(data?.error || "Failed to mark listing as popular");
      }
    } catch (err) {
      console.error("Mark popular error:", err);
      alert(err instanceof Error ? err.message : "Failed to mark listing as popular");
    }
  }

  // ADD LOCATION: save to backend and local state
  async function handleAddLocationSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const country = ((form.elements.namedItem("country") as HTMLInputElement)?.value || "").trim();
    const city = ((form.elements.namedItem("city") as HTMLInputElement)?.value || "").trim();
    const town = ((form.elements.namedItem("town") as HTMLInputElement)?.value || "").trim();

    if (!country || !city || !town) {
      alert("All fields are required");
      return;
    }

    // prevent duplicates (exact match)
    const exists = locations.some(
      (l) =>
        l.country.toLowerCase() === country.toLowerCase() &&
        l.city.toLowerCase() === city.toLowerCase() &&
        l.town.toLowerCase() === town.toLowerCase()
    );
    if (exists) {
      alert("This location already exists");
      setSelCountry(country);
      setSelCity(city);
      setSelTown(town);
      setShowAddLocation(false);
      return;
    }

    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch("/api/locations", {
        method: "POST",
        headers,
        body: JSON.stringify({ country, city, town }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.location) {
        // persist returned location
        const created = data.location as Location;
        setLocations((prev) => [...prev, created]);
        setSelCountry(created.country);
        setSelCity(created.city);
        setSelTown(created.town);
        setShowAddLocation(false);
      } else {
        alert(data?.error || "Failed to create location");
      }
    } catch (err) {
      console.error("Add location error:", err);
      alert(err instanceof Error ? err.message : "Failed to add location");
    }
  }

  return (
    <DashboardLayoutAdmin>
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Admin Dashboard</h1>

      {/* ACTION BUTTONS */}
      <div className="mb-8 grid grid-cols-1 sm:grid-cols-4 gap-4">
        <button
          onClick={() => setShowCreateListing(true)}
          className="p-4 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition"
        >
          + Create Listing
        </button>
        <button
          onClick={() => setShowCreateCategory(true)}
          className="p-4 bg-green-600 text-white rounded-lg hover:bg-green-500 transition"
        >
          + Create Category
        </button>
        <button
          onClick={() => setShowMarkPopular(true)}
          className="p-4 bg-purple-600 text-white rounded-lg hover:bg-purple-500 transition"
        >
          + Mark Listing as Popular
        </button>
        <button
          onClick={() => setShowAddLocation(true)}
          className="p-4 bg-yellow-600 text-white rounded-lg hover:bg-yellow-500 transition"
        >
          + Add Location
        </button>
      </div>

      {/* CREATE LISTING MODAL */}
      {showCreateListing && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded-xl w-full max-w-md sm:mx-4 shadow-lg max-h-[90vh] overflow-auto">
            <h2 className="text-xl font-semibold m-4">Create New Listing</h2>
            <form onSubmit={handleCreateListing} className="space-y-3">
              <input
                name="title"
                placeholder="Title"
                className="w-full p-2 border rounded"
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  name="price"
                  placeholder="Price"
                  type="number"
                  className="w-full p-2 border rounded"
                  required
                />

                <select
                  name="pricePeriod"
                  value={pricePeriod}
                  onChange={(e) => setPricePeriod(e.target.value)}
                  className="w-full p-2 border rounded"
                >
                  <option value="PER_NIGHT">Per night</option>
                  <option value="PER_MONTH">Per month</option>
                  <option value="ANNUALLY">Annually</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="DAILY">Daily</option>
                </select>
              </div>
              <input list="create-owners-list" name="owner" placeholder="Type owner email (optional)" className="w-full p-2 border rounded" />
              <datalist id="create-owners-list">
                <option value="" key="unassigned">(Unassigned)</option>
                {owners.map(o => (<option key={o.id} value={o.email}>{o.email} — {o.role}</option>))}
              </datalist>

              <input
                name="mapUrl"
                placeholder="Google Maps URL (optional)"
                value={mapUrl}
                onChange={(e) => setMapUrl(e.target.value)}
                className="w-full p-2 border rounded"
              />

              <div>
                <label className="block text-sm font-medium mb-1">About this property (description)</label>
                <textarea name="description" placeholder="Write a short description for the listing" className="w-full p-2 border rounded" />
              </div>

              {/* Amenities tag input */}
              <div>
                <label className="block text-sm font-medium mb-1">Amenities</label>
                <div className="flex gap-2 mb-2 flex-wrap">
                  {createAmenities.map((a, i) => (
                    <span key={i} className="px-2 py-1 bg-gray-100 text-sm rounded flex items-center gap-2">
                      {a}
                      <button type="button" onClick={() => setCreateAmenities(prev => prev.filter((_, idx) => idx !== i))} className="text-xs text-red-500">×</button>
                    </span>
                  ))}
                </div>
                <input value={amenityInput} onChange={(e) => setAmenityInput(e.target.value)} onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    const val = amenityInput.trim().replace(/,$/, '');
                    if (val) {
                      setCreateAmenities(prev => Array.from(new Set([...prev, val])));
                      setAmenityInput('');
                    }
                  }
                }} placeholder="Type an amenity and press Enter or comma" className="w-full p-2 border rounded" />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select
                  name="categoryId"
                  value={selCategory ?? ""}
                  onChange={(e) => setSelCategory(e.target.value || null)}
                  className="w-full p-2 border rounded"
                >
                  <option value="">(None)</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <label className="block text-sm font-medium mb-1">Location</label>

              {/* Cascading selects driven by `locations` state */}
              <div className="space-y-2">
                <select
                  name="country"
                  value={selCountry}
                  onChange={(e) => {
                    setSelCountry(e.target.value);
                    setSelCity("");
                    setSelTown("");
                  }}
                  className="w-full p-2 border rounded"
                  required
                >
                  <option value="">Select Country</option>
                  {uniqueCountries.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  name="city"
                  value={selCity}
                  onChange={(e) => {
                    setSelCity(e.target.value);
                    setSelTown("");
                  }}
                  className="w-full p-2 border rounded"
                  required
                  disabled={!selCountry}
                >
                  <option value="">Select City</option>
                  {uniqueCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  name="town"
                  value={selTown}
                  onChange={(e) => setSelTown(e.target.value)}
                  className="w-full p-2 border rounded"
                  required
                  disabled={!selCity}
                >
                  <option value="">Select Town</option>
                  {uniqueTowns.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>

                <div className="flex gap-2">
                  <button
                    type="button"
                    className="px-2 py-1 bg-yellow-500 text-white rounded"
                    onClick={() => setShowAddLocation(true)}
                  >
                    + Add Location
                  </button>

                  {/* quick-clear buttons (optional) */}
                  <button
                    type="button"
                    className="px-2 py-1 bg-gray-200 rounded"
                    onClick={() => {
                      setSelCountry("");
                      setSelCity("");
                      setSelTown("");
                    }}
                  >
                    Clear
                  </button>
                </div>
              </div>

              <label className="block text-sm font-medium mb-1">Working Days</label>
              <input
                name="workingDays"
                placeholder="e.g. Mon-Fri"
                className="w-full p-2 border rounded"
                required
              />
              <label className="block text-sm font-medium mb-1">Working Hours</label>
              <input
                name="workingHours"
                placeholder="e.g. 9am-5pm"
                className="w-full p-2 border rounded"
                required
              />

              <div>
                <label className="block text-sm font-medium mb-1">Upload images (up to 10)</label>

                {/* Hidden file input used by the tiles */}
                <input
                  ref={imagesInputRef}
                  name="images"
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    const files = e.target.files;
                    if (!files) return;
                    const list = Array.from(files).slice(0, 10);
                    // Revoke previous previews
                    selectedPreviews.forEach((u) => { try { URL.revokeObjectURL(u); } catch {} });
                    const urls = list.map((f) => URL.createObjectURL(f));
                    setSelectedPreviews(urls);
                    setSelectedFiles(list);
                  }}
                />

                {/* Grid of tiles */}
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {selectedPreviews.length === 0 ? (
                    // show a single upload placeholder when no images selected
                    <div onClick={() => imagesInputRef.current?.click()} className="h-24 rounded border-dashed border-2 border-gray-300 flex items-center justify-center cursor-pointer text-gray-500">
                      <div className="text-center">
                        <div className="text-2xl">📷</div>
                        <div className="text-sm mt-1">Upload</div>
                      </div>
                    </div>
                  ) : (
                    // show each preview as a tile with remove button; last tile shows + to add more
                    selectedPreviews.map((src, idx) => (
                      <div key={idx} className="relative h-24 w-full rounded overflow-hidden border bg-gray-50">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt={`preview-${idx}`} className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            // revoke URL and remove file/preview at idx
                            try { URL.revokeObjectURL(src); } catch (e) {}
                            setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
                            setSelectedPreviews((prev) => prev.filter((_, i) => i !== idx));
                            // Clear the input value so re-selecting same file works
                            if (imagesInputRef.current) imagesInputRef.current.value = "";
                          }}
                          className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs"
                          aria-label={`Remove image ${idx + 1}`}
                        >
                          ×
                        </button>

                        {idx === selectedPreviews.length - 1 && selectedPreviews.length < 10 && (
                          <button type="button" onClick={() => imagesInputRef.current?.click()} className="absolute bottom-1 right-1 bg-white bg-opacity-80 rounded-full p-1 text-sm">+</button>
                        )}
                      </div>
                    ))
                  )}

                  {/* If fewer than 10, show add tile(s) to fill up grid visually */}
                  {selectedPreviews.length > 0 && selectedPreviews.length < 10 && (
                    <div onClick={() => imagesInputRef.current?.click()} className="h-24 rounded border-dashed border-2 border-gray-300 flex items-center justify-center cursor-pointer text-gray-500">
                      <div className="text-center">
                        <div className="text-2xl">➕</div>
                        <div className="text-xs mt-1">Add</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Availability (count)</label>
                  <input type="number" name="availabilityCount" min={0} value={availabilityCount} onChange={(e) => setAvailabilityCount(parseInt(e.target.value || '0'))} className="w-full p-2 border rounded" />
                </div>

              <div className="flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setShowCreateListing(false)} className="px-4 py-2 text-gray-600 hover:text-gray-800">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD LOCATION MODAL */}
      {showAddLocation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl w-full max-w-md sm:mx-4 shadow-lg max-h-[90vh] overflow-auto">
            <h2 className="text-xl font-semibold mb-4">Add Location</h2>
            <form onSubmit={handleAddLocationSubmit} className="space-y-3">
              <input name="country" placeholder="Country" className="w-full p-2 border rounded" required />
              <input name="city" placeholder="City" className="w-full p-2 border rounded" required />
              <input name="town" placeholder="Town" className="w-full p-2 border rounded" required />

              <div className="flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setShowAddLocation(false)} className="px-4 py-2 text-gray-600 hover:text-gray-800">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE CATEGORY MODAL */}
      {showCreateCategory && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl w-full max-w-md shadow-lg">
            <h2 className="text-xl font-semibold mb-4">Create New Category</h2>
            <form onSubmit={handleCreateCategory} className="space-y-3">
              <input name="name" placeholder="Category Name" className="w-full p-2 border rounded" required />
              <textarea name="description" placeholder="Description" className="w-full p-2 border rounded" />
              <div>
                <label className="block text-sm font-medium mb-1">Category Image (optional)</label>
                <input name="image" type="file" accept="image/*" className="w-full" />
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setShowCreateCategory(false)} className="px-4 py-2 text-gray-600 hover:text-gray-800">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MARK POPULAR MODAL */}
      {showMarkPopular && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl w-full max-w-lg shadow-lg">
            <h2 className="text-xl font-semibold mb-4">Mark Listing as Popular</h2>
              <div className="space-y-2">
                <input
                  value={popularSearch}
                  onChange={(e) => setPopularSearch(e.target.value)}
                  placeholder="Search by title or id"
                  className="w-full p-2 border rounded mb-2 text-sm"
                />

                <ul className="space-y-2 max-h-60 overflow-y-auto">
                  {listings
                    .filter((listing: any) => {
                      const q = popularSearch.trim().toLowerCase();
                      if (!q) return true;
                      if (listing.id === q) return true;
                      return String(listing.title || "").toLowerCase().includes(q);
                    })
                    .map((listing: any) => (
                      <li key={listing.id} className="flex items-center justify-between border-b py-2 text-sm">
                        <span className="truncate">{listing.title}</span>
                        <button onClick={() => markAsPopular(listing.id)} className="text-yellow-600 hover:text-yellow-800 font-medium">Mark Popular</button>
                      </li>
                    ))}
                </ul>
              </div>
            <div className="flex justify-end mt-4">
              <button onClick={() => setShowMarkPopular(false)} className="px-4 py-2 text-gray-600 hover:text-gray-800">Close</button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayoutAdmin>
  );
}
