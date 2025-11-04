"use client";

import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";
import { useState, useEffect } from "react";

export default function DashboardAdminPage() {
  const [showCreateListing, setShowCreateListing] = useState(false);
  const [selectedPreviews, setSelectedPreviews] = useState<string[]>([]);
  const [showCreateCategory, setShowCreateCategory] = useState(false);
  const [showMarkPopular, setShowMarkPopular] = useState(false);
  const [listings, setListings] = useState<any[]>([]);

  useEffect(() => {
    if (showMarkPopular) {
      fetch("/api/listings")
        .then((res) => res.json())
        .then((data) => setListings(data.listings || []))
        .catch((err) => console.error("Failed to fetch listings:", err));
    }
  }, [showMarkPopular]);

  async function handleCreateListing(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      const form = e.currentTarget;
      const formData = new FormData(form);

      const title = (formData.get("title") as string | null)?.trim() || "";
      const priceRaw = (formData.get("price") as string | null) || "";
      const location = (formData.get("location") as string | null)?.trim() || "";

      if (!title || !location) {
        alert("Title and location are required");
        return;
      }

      const price = parseFloat(priceRaw as string);
      if (isNaN(price) || price <= 0) {
        alert("Please enter a valid price greater than 0");
        return;
      }

      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = {};
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch("/api/listings/create", {
        method: "POST",
        headers,
        credentials: "include",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        alert("Listing created successfully!");
        setShowCreateListing(false);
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

  return (
    <DashboardLayoutAdmin>
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Admin Dashboard</h1>

      <div className="mb-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button onClick={() => setShowCreateListing(true)} className="p-4 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition">+ Create Listing</button>
        <button onClick={() => setShowCreateCategory(true)} className="p-4 bg-green-600 text-white rounded-lg hover:bg-green-500 transition">+ Create Category</button>
        <button onClick={() => setShowMarkPopular(true)} className="p-4 bg-purple-600 text-white rounded-lg hover:bg-purple-500 transition">+ Mark Listing as Popular</button>
      </div>

      <section className="mb-8">
        <h2 className="text-2xl font-semibold mb-2">Pending Listings</h2>
        <p>Here admins will see pending listings to approve/reject.</p>
      </section>

      <section>
        <h2 className="text-2xl font-semibold mb-2">Manage Users</h2>
        <p>Here admins will manage user roles.</p>
      </section>

      {showCreateListing && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl w-full max-w-md shadow-lg">
            <h2 className="text-xl font-semibold mb-4">Create New Listing</h2>
            <form onSubmit={handleCreateListing} className="space-y-3">
              <input name="title" placeholder="Title" className="w-full p-2 border rounded" required />
              <input name="price" placeholder="Price" type="number" className="w-full p-2 border rounded" required />
              <input name="location" placeholder="Location" className="w-full p-2 border rounded" required />

              <div>
                <label className="block text-sm font-medium mb-1">Upload images (up to 10)</label>
                <input name="images" type="file" accept="image/*" multiple className="w-full" onChange={(e) => {
                  const files = e.target.files;
                  if (!files) return;
                  const list = Array.from(files).slice(0, 10);
                  const urls = list.map((f) => URL.createObjectURL(f));
                  setSelectedPreviews(urls);
                }} />

                {selectedPreviews.length > 0 && (
                  <div className="mt-2 grid grid-cols-5 gap-2">
                    {selectedPreviews.map((src, idx) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={idx} src={src} alt={`preview-${idx}`} className="h-16 w-full object-cover rounded" />
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setShowCreateListing(false)} className="px-4 py-2 text-gray-600 hover:text-gray-800">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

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

      {showMarkPopular && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl w-full max-w-lg shadow-lg">
            <h2 className="text-xl font-semibold mb-4">Mark Listing as Popular</h2>
            <ul className="space-y-2 max-h-60 overflow-y-auto">
              {listings.map((listing: any) => (
                <li key={listing.id} className="flex items-center justify-between border-b py-2 text-sm">
                  <span>{listing.title}</span>
                  <button onClick={() => markAsPopular(listing.id)} className="text-yellow-600 hover:text-yellow-800 font-medium">Mark Popular</button>
                </li>
              ))}
            </ul>

            <div className="flex justify-end mt-4">
              <button onClick={() => setShowMarkPopular(false)} className="px-4 py-2 text-gray-600 hover:text-gray-800">Close</button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayoutAdmin>
  );
}
