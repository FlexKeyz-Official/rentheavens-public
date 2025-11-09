"use client";

import { useState } from "react";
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title,
          price,
          location,
          mapUrl,
          image: null, // optional placeholder
          pricePeriod,
          availability,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create listing");

      // ✅ Redirect after successful creation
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
