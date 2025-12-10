"use client";

import { useEffect, useState } from "react";
import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";
import Link from 'next/link';

interface Listing {
  id: string;
  title: string;
  location: string;
  price: number;
  pricePeriod?: string | null;
  status: string;
  user?: { email?: string } | null;
}

const mapPricePeriod = (period: string): string => {
  const mapping: Record<string, string> = {
    "DAILY": "day",
    "WEEKLY": "week",
    "MONTHLY": "month",
    "YEARLY": "year",
  };
  return mapping[period] || period;
};

export default function AdminListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"PENDING" | "APPROVED" | "REJECTED">("PENDING");

  const tabs: ("PENDING" | "APPROVED" | "REJECTED")[] = ["PENDING", "APPROVED", "REJECTED"];

  useEffect(() => {
    fetchListings(activeTab);
  }, [activeTab]);

  const fetchListings = async (status: string) => {
    setLoading(true);
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch(`/api/admin/listings?status=${status}`, {
        method: "GET",
        credentials: "include",
        headers,
      });
      const data = await res.json();
      setListings(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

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
      if (res.ok) fetchListings(activeTab);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <DashboardLayoutAdmin>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Manage Listings</h1>
        <Link href="/admin/listings/create" className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">
          + Create Listing
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg font-medium ${activeTab === tab ? "bg-purple-600 text-white" : "bg-gray-200 text-gray-700"}`}
          >
            {tab.charAt(0) + tab.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <p>Loading...</p>
      ) : listings.length === 0 ? (
        <p className="text-gray-600">No listings found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full table-auto border-collapse">
            <thead>
              <tr className="bg-gray-200">
                <th className="px-4 py-2 border text-left">Title</th>
                <th className="px-4 py-2 border text-left">Location</th>
                <th className="px-4 py-2 border text-left">Price</th>
                <th className="px-4 py-2 border text-left">User</th>
                <th className="px-4 py-2 border text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((listing) => (
                <tr key={listing.id} className="bg-white hover:bg-gray-50">
                  <td className="border px-4 py-2">{listing.title}</td>
                  <td className="border px-4 py-2">{listing.location}</td>
                  <td className="border px-4 py-2">
                    <div className="whitespace-normal">
                      <span className="font-medium">GH₵{listing.price}</span>
                      {listing.pricePeriod && (
                        <span className="ml-0 sm:ml-2 text-sm text-gray-600 font-medium block sm:inline">/{mapPricePeriod(listing.pricePeriod)}</span>
                      )}
                    </div>
                  </td>
                  <td className="border px-4 py-2">{listing.user?.email || 'Unassigned'}</td>
                  <td className="border px-4 py-2">
                    <div className="flex gap-2 flex-wrap">
                      {activeTab === "PENDING" && (
                        <>
                          <button className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700" onClick={() => handleAction(listing.id, "APPROVED")}>Approve</button>
                          <button className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700" onClick={() => handleAction(listing.id, "REJECTED")}>Reject</button>
                        </>
                      )}
                      <Link href={`/admin/listings/${listing.id}/edit`} className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">Edit</Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayoutAdmin>
  );
}
