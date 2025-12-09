"use client";

import { useEffect, useState } from "react";
import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";
import { AlertCircle, CheckCircle, XCircle } from "lucide-react";

type Application = {
  id: string;
  userId: string;
  applicant?: { email?: string; name?: string } | null;
  status: string;
  createdAt: string;
  [key: string]: any;
};

type Listing = {
  id: string;
  title: string;
  location: string;
  price: number;
  pricePeriod?: string | null;
  status: string;
  user?: { email?: string } | null;
  images?: string[];
  image?: string;
};

export default function AdminApprovalsPage() {
  const [activeTab, setActiveTab] = useState<"applications" | "listings">("applications");
  const [applications, setApplications] = useState<Application[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeTab === "applications") {
      fetchApplications();
    } else {
      fetchPendingListings();
    }
  }, [activeTab]);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;

      // Diagnostics: preview token and attempt to decode payload for quick visibility
      try {
        console.log("[diag] clientToken present:", !!clientToken);
        if (clientToken) {
          console.log("[diag] token (first 80 chars):", clientToken.substring(0, 80) + "...");
          const parts = clientToken.split('.');
          if (parts.length === 3) {
            const payload = JSON.parse(decodeURIComponent(escape(window.atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))));
            console.log('[diag] token payload:', payload);
            if (payload.exp) {
              const expDate = new Date(payload.exp * 1000);
              console.log('[diag] token expires at:', expDate.toISOString());
            }
          } else {
            console.warn('[diag] token does not look like a JWT');
          }
        }
      } catch (diagErr) {
        console.warn('[diag] failed to decode token payload:', diagErr);
      }

      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch("/api/admin/pending/applications", {
        method: "GET",
        credentials: "include",
        headers,
      });

      let data: any;
      try {
        data = await res.json();
      } catch (parseErr) {
        console.error("Failed to parse response:", parseErr);
        // also log raw text for debugging
        try {
          const text = await res.text();
          console.error('[diag] raw response text:', text.substring(0, 1000));
        } catch (tErr) {
          console.warn('[diag] could not read raw response text', tErr);
        }
        setApplications([]);
        setLoading(false);
        return;
      }

      if (!res.ok) {
        console.error("Failed to fetch applications:", data.error);
        
        // Handle expired or invalid token - redirect to login
        if (data.error && (data.error.includes("jwt expired") || data.error.includes("Invalid token") || data.error.includes("Unauthorized"))) {
          console.warn("Token expired or invalid - redirecting to login");
          if (typeof window !== "undefined") {
            localStorage.removeItem("rh_token_client");
            window.location.href = "/auth/login?expired=1";
          }
          return;
        }
        
        setApplications([]);
        setLoading(false);
        return;
      }

      setApplications(data.applications || []);
    } catch (err) {
      console.error("Error fetching applications:", err);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingListings = async () => {
    setLoading(true);
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch("/api/admin/listings?status=PENDING", {
        method: "GET",
        credentials: "include",
        headers,
      });

      let data: any;
      try {
        data = await res.json();
      } catch (parseErr) {
        console.error("Failed to parse listings response:", parseErr);
        setListings([]);
        setLoading(false);
        return;
      }

      if (!res.ok) {
        console.error("Failed to fetch pending listings:", data.error);
        
        // Handle expired or invalid token - redirect to login
        if (data.error && (data.error.includes("jwt expired") || data.error.includes("Invalid token") || data.error.includes("Unauthorized"))) {
          console.warn("Token expired or invalid - redirecting to login");
          if (typeof window !== "undefined") {
            localStorage.removeItem("rh_token_client");
            window.location.href = "/auth/login?expired=1";
          }
          return;
        }
        
        setListings([]);
        setLoading(false);
        return;
      }

      setListings(Array.isArray(data) ? data : data.listings || []);
    } catch (err) {
      console.error("Failed to fetch pending listings:", err);
      setListings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleApplicationAction = async (id: string, action: "APPROVED" | "REJECTED") => {
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch(`/api/admin/pending/applications`, {
        method: "POST",
        credentials: "include",
        headers,
        body: JSON.stringify({ 
          id, 
          action: action === "APPROVED" ? "APPROVE" : "REJECT"
        }),
      });

      if (res.ok) {
        fetchApplications();
      }
    } catch (err) {
      console.error("Failed to update application:", err);
    }
  };

  const handleListingAction = async (id: string, action: "APPROVED" | "REJECTED") => {
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch(`/api/admin/listings?id=${id}`, {
        method: "PATCH",
        credentials: "include",
        headers,
        body: JSON.stringify({ status: action }),
      });

      if (res.ok) {
        fetchPendingListings();
      } else {
        const errorData = await res.json();
        console.error("Failed to update listing:", errorData.error);
      }
    } catch (err) {
      console.error("Failed to update listing:", err);
    }
  };

  return (
    <DashboardLayoutAdmin>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">Approvals</h1>

        {/* Tabs */}
        <div className="flex gap-4 border-b border-gray-200">
          <button
            onClick={() => setActiveTab("applications")}
            className={`pb-3 px-4 font-medium transition-colors ${
              activeTab === "applications"
                ? "border-b-2 border-purple-600 text-purple-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Pending Applications
          </button>
          <button
            onClick={() => setActiveTab("listings")}
            className={`pb-3 px-4 font-medium transition-colors ${
              activeTab === "listings"
                ? "border-b-2 border-purple-600 text-purple-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Pending Listings
          </button>
        </div>

        {/* Applications Tab */}
        {activeTab === "applications" && (
          <div className="space-y-4">
            {loading ? (
              <p className="text-gray-500">Loading applications...</p>
            ) : applications.length === 0 ? (
              <div className="flex items-center justify-center py-8 text-gray-500">
                <AlertCircle size={20} className="mr-2" />
                <p>No pending applications</p>
              </div>
            ) : (
              <div className="space-y-3">
                {applications.map((app) => (
                  <div key={app.id} className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200 hover:shadow-md transition">
                    <div>
                      <p className="font-medium text-gray-900">{app.applicant?.email || "Unknown User"}</p>
                      <p className="text-sm text-gray-500">{new Date(app.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApplicationAction(app.id, "APPROVED")}
                        className="flex items-center gap-1 px-3 py-2 bg-green-100 text-green-700 rounded hover:bg-green-200 transition"
                      >
                        <CheckCircle size={16} />
                        Approve
                      </button>
                      <button
                        onClick={() => handleApplicationAction(app.id, "REJECTED")}
                        className="flex items-center gap-1 px-3 py-2 bg-red-100 text-red-700 rounded hover:bg-red-200 transition"
                      >
                        <XCircle size={16} />
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Listings Tab */}
        {activeTab === "listings" && (
          <div className="space-y-4">
            {loading ? (
              <p className="text-gray-500">Loading pending listings...</p>
            ) : listings.length === 0 ? (
              <div className="flex items-center justify-center py-8 text-gray-500">
                <AlertCircle size={20} className="mr-2" />
                <p>No pending listings</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full table-auto border-collapse">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Title</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Location</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Price</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Landlord</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listings.map((listing) => (
                      <tr key={listing.id} className="border-b border-gray-200 hover:bg-gray-50 transition">
                        <td className="px-4 py-3 text-sm text-gray-900">{listing.title}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{listing.location}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">GH₵{listing.price}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{listing.user?.email || "Unassigned"}</td>
                        <td className="px-4 py-3 text-sm flex gap-2">
                          <button
                            onClick={() => handleListingAction(listing.id, "APPROVED")}
                            className="flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 transition text-xs"
                          >
                            <CheckCircle size={14} />
                            Approve
                          </button>
                          <button
                            onClick={() => handleListingAction(listing.id, "REJECTED")}
                            className="flex items-center gap-1 px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition text-xs"
                          >
                            <XCircle size={14} />
                            Reject
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayoutAdmin>
  );
}
