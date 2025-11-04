"use client";

import { useEffect, useState } from "react";
import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";

interface Listing {
  id: string;
  title: string;
  location: string;
  price: number;
  status: string;
  user: { email: string };
}

export default function PendingListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPending = async () => {
    try {
      const res = await fetch("/api/admin/pending-listings");
      const data = await res.json();
      setListings(data.listings || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleAction = async (id: string, action: "APPROVED" | "REJECTED") => {
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch(`/api/admin/listings/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers,
        body: JSON.stringify({ status: action }),
      });
      if (res.ok) fetchPending();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <DashboardLayoutAdmin>
      <h1 className="text-2xl font-bold mb-6">Pending Listings</h1>
      {loading ? (
        <p>Loading...</p>
      ) : listings.length === 0 ? (
        <p>No pending listings</p>
      ) : (
        <table className="w-full table-auto border-collapse">
          <thead>
            <tr className="bg-gray-200">
              <th className="px-4 py-2 border">Title</th>
              <th className="px-4 py-2 border">Location</th>
              <th className="px-4 py-2 border">Price</th>
              <th className="px-4 py-2 border">User</th>
              <th className="px-4 py-2 border">Actions</th>
            </tr>
          </thead>
          <tbody>
            {listings.map((listing) => (
              <tr key={listing.id} className="bg-white hover:bg-gray-50">
                <td className="border px-4 py-2">{listing.title}</td>
                <td className="border px-4 py-2">{listing.location}</td>
                <td className="border px-4 py-2">GH₵{listing.price}</td>
                <td className="border px-4 py-2">{listing.user.email}</td>
                <td className="border px-4 py-2 flex gap-2">
                  <button
                    className="px-3 py-1 bg-green-600 text-white rounded"
                    onClick={() => handleAction(listing.id, "APPROVED")}
                  >
                    Approve
                  </button>
                  <button
                    className="px-3 py-1 bg-red-600 text-white rounded"
                    onClick={() => handleAction(listing.id, "REJECTED")}
                  >
                    Reject
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </DashboardLayoutAdmin>
  );
}
