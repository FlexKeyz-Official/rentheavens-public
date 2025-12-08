"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard/DashboardLayout";

export default function CreateListingPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [pricePeriod, setPricePeriod] = useState("PER_MONTH");
  const [availability, setAvailability] = useState(true);
  const [mapUrl, setMapUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [images, setImages] = useState<Array<{ file: File; preview: string }>>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      // revoke object URLs
      images.forEach((i) => { try { URL.revokeObjectURL(i.preview); } catch {} });
    };
  }, [images]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const fd = new FormData();
      fd.append("title", title);
      fd.append("price", String(price));
      fd.append("location", location);
      fd.append("pricePeriod", pricePeriod);
      fd.append("availability", String(availability));
      if (mapUrl) fd.append("mapUrl", mapUrl);

      // append images in visual order
      for (const img of images) {
        fd.append("images", img.file);
      }

      const token = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch("/api/listings/create", {
        method: "POST",
        credentials: "include",
        headers,
        body: fd,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create listing");

      router.push("/dashboard");
    } catch (err: any) {
      console.error("Create listing error:", err);
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  }

  return (
    <DashboardLayout>
      <section className="max-w-3xl mx-auto bg-white p-6 rounded-xl shadow-md">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Become a Host</h1>

        {error && <p className="text-red-500 mb-4">{error}</p>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="text"
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
            required
          />

          <input
            type="number"
            placeholder="Price (USD)"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
            required
          />

          <select value={pricePeriod} onChange={(e) => setPricePeriod(e.target.value)} className="border rounded-md p-2">
            <option value="PER_MONTH">Per month</option>
            <option value="ANNUALLY">Annually</option>
            <option value="WEEKLY">Weekly</option>
            <option value="DAILY">Daily</option>
          </select>

          <label className="flex items-center gap-2">
            <input type="checkbox" checked={availability} onChange={(e) => setAvailability(e.target.checked)} />
            <span className="text-sm">Available</span>
          </label>

          <input
            type="text"
            placeholder="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
            required
          />

          {/* Image upload UI: single upload icon that becomes preview with + to add more */}
          <div>
            <label className="block text-sm font-medium mb-1">Images</label>
            <div className="flex flex-wrap gap-3">
              {images.length === 0 ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="w-40 h-40 border-dashed border-2 border-gray-300 rounded-md flex items-center justify-center cursor-pointer text-gray-500"
                >
                  <div className="text-center">
                    <div className="text-3xl">📷</div>
                    <div className="text-sm mt-1">Upload image</div>
                  </div>
                </div>
              ) : (
                images.map((img, idx) => (
                  <div key={idx} className="relative w-40 h-40 rounded-md overflow-hidden border bg-gray-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.preview} alt={`preview-${idx}`} className="w-full h-full object-cover" />
                    <button type="button" onClick={() => {
                      // remove
                      setImages(prev => {
                        const copy = [...prev];
                        const removed = copy.splice(idx, 1)[0];
                        try { URL.revokeObjectURL(removed.preview); } catch {}
                        return copy;
                      });
                    }} className="absolute top-1 right-1 bg-white bg-opacity-80 rounded-full p-1 text-sm">✕</button>

                    {idx === images.length - 1 && (
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="absolute bottom-1 right-1 bg-white bg-opacity-80 rounded-full p-1 text-sm">+</button>
                    )}
                  </div>
                ))
              )}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const preview = URL.createObjectURL(f);
              setImages(prev => [...prev, { file: f, preview }]);
              // clear input to allow re-uploading same file if removed
              e.currentTarget.value = "";
            }} />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bg-purple-600 text-white py-2 px-4 rounded-md hover:bg-purple-700 transition"
          >
            {loading ? "Creating..." : "Create Listing"}
          </button>
        </form>
      </section>
    </DashboardLayout>
  );
}