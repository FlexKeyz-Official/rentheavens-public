"use client";

import { useEffect, useState } from "react";
import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";

export default function PendingLandlordApplications() {
  const [apps, setApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchApps = async () => {
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch("/api/admin/pending/applications", { 
        method: "GET",
        headers,
        credentials: "include"
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error("Failed to load pending applications. Status:", res.status);
        console.error("Response body:", errorText);
        setApps([]);
        return;
      }
      
      const data = await res.json();
      setApps(data.applications || []);
    } catch (err) {
      console.error("Error fetching applications:", err);
      setApps([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApps();
  }, []);

  const handleAction = async (id: string, action: "APPROVE" | "REJECT") => {
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch("/api/admin/pending/applications", {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({ id, action }),
      });
      if (res.ok) {
        fetchApps();
      } else {
        const errorText = await res.text();
        console.error("Action failed. Status:", res.status, "Response:", errorText);
      }
    } catch (err) {
      console.error("Error performing action:", err);
    }
  };

  return (
    <DashboardLayoutAdmin>
      <h1 className="text-2xl font-bold mb-6">Approvals — Landlord Applications</h1>

      {loading ? (
        <p>Loading...</p>
      ) : apps.length === 0 ? (
        <p>No pending applications</p>
      ) : (
        <div className="space-y-4">
          {apps.map((app) => (
            <div key={app.id} className="bg-white rounded p-4 flex items-center justify-between">
              <div>
                <div className="font-semibold">{app.applicant?.email || app.userId}</div>
                <div className="text-sm text-gray-600">Submitted: {new Date(app.createdAt).toLocaleString()}</div>
                <pre className="mt-2 text-xs text-gray-700">{JSON.stringify(app.responses || {}, null, 2)}</pre>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleAction(app.id, "APPROVE")} className="px-3 py-1 bg-green-600 text-white rounded">Approve</button>
                <button onClick={() => handleAction(app.id, "REJECT")} className="px-3 py-1 bg-red-600 text-white rounded">Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayoutAdmin>
  );
}
