export const metadata = {
  title: "Create a Listing",
  description: "Create and publish your rental listing on RentHeavens.",
  openGraph: {
    title: "Create a Listing",
    description: "Host your property and reach more renters.",
    url: "https://www.rentheavens.com/create",
    siteName: "RentHeavens",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Create a Listing",
    description: "Publish your property effortlessly.",
    images: ["/og-image.png"],
  },
} as const;
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard/DashboardLayout";

export default function CreateListingPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pricePeriod, setPricePeriod] = useState("PER_MONTH");
  const [availability, setAvailability] = useState(true);
  const [mapUrl, setMapUrl] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const formData = new FormData();
  formData.append("title", title);
  formData.append("price", price);
  formData.append("location", location);
  formData.append("pricePeriod", pricePeriod);
  formData.append("availability", availability ? "true" : "false");
  if (mapUrl) formData.append("mapUrl", mapUrl);
      if (image) formData.append("image", image);

      const res = await fetch("/api/listings", {

        method: "POST",
        body: formData,
        credentials: "include",
      });

      const data = await res.json();

      if (res.ok) {
        router.push("/dashboard"); // redirect to dashboard after creation
      } else {
        setError(data.error || "Failed to create listing");
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <section className="max-w-3xl mx-auto bg-white p-6 rounded-xl shadow-md">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Become a Host</h1>

        {error && <p className="text-red-500 mb-4">{error}</p>}

        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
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
            <option value="PER_NIGHT">Per night</option>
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

          <input
            type="text"
            placeholder="Google Maps URL (optional)"
            value={mapUrl}
            onChange={(e) => setMapUrl(e.target.value)}
            className="border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />

          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImage(e.target.files?.[0] || null)}
            className="border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />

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
