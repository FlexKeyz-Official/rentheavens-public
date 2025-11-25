"use client";

import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";
import { useEffect, useMemo, useState } from "react";

type ResvItem = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  guests?: number | null;
  notes?: string | null;
  checkIn?: string | null;
  checkOut?: string | null;
  createdAt?: string | null;
  listing?: {
    id?: string;
    title?: string | null;
    owner?: { id?: string; email?: string } | null;
    createdAt?: string | null;
  } | null;
};

export default function AdminReservationsPage() {
  const [reservations, setReservations] = useState<ResvItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const perPage = 12;

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch('/api/admin/reservations');
        if (!res.ok) throw new Error('Failed to load reservations');
        const data = await res.json();
        if (mounted) setReservations(data.reservations || []);
      } catch (e) {
        console.error(e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return reservations;
    return reservations.filter(r => {
      return (
        r.id.toLowerCase().includes(q) ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        (r.listing?.id || '').toLowerCase().includes(q) ||
        (r.listing?.title || '').toLowerCase().includes(q)
      );
    });
  }, [reservations, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / perPage));
  const pageItems = filtered.slice((page - 1) * perPage, page * perPage);

  useEffect(() => { setPage(1); }, [query]);

  return (
    <DashboardLayoutAdmin>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold">Reservations</h1>
        <div className="flex gap-2 items-center">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, email, listing id or title" className="p-2 border rounded w-full md:w-72" />
        </div>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="space-y-4">
          {/* Table for desktop */}
          <div className="hidden md:block bg-white rounded shadow p-4 overflow-x-auto">
            {filtered.length === 0 ? <p>No reservations found.</p> : (
              <table className="w-full table-auto">
                <thead>
                  <tr className="text-left text-sm text-gray-600">
                    <th className="p-2">Reservation ID</th>
                    <th className="p-2">Name</th>
                    <th className="p-2">Email</th>
                    <th className="p-2">Listing ID</th>
                    <th className="p-2">Listing Title</th>
                    <th className="p-2">Owner</th>
                    <th className="p-2">Published</th>
                    <th className="p-2">Reserved At</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map(r => (
                    <tr key={r.id} className="border-t text-sm">
                      <td className="p-2 font-mono text-xs text-gray-700">{r.id}</td>
                      <td className="p-2">{r.name}</td>
                      <td className="p-2">{r.email}</td>
                      <td className="p-2 font-mono text-xs">{r.listing?.id || '-'}</td>
                      <td className="p-2">{r.listing?.title || '-'}</td>
                      <td className="p-2">{r.listing?.owner?.email || 'Unassigned'}</td>
                      <td className="p-2">{r.listing?.createdAt ? new Date(r.listing.createdAt).toLocaleString() : '-'}</td>
                      <td className="p-2">{r.createdAt ? new Date(r.createdAt).toLocaleString() : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {pageItems.length === 0 ? <p>No reservations found.</p> : (
              pageItems.map(r => (
                <div key={r.id} className="bg-white rounded shadow p-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-sm text-gray-600">Reservation</div>
                      <div className="font-medium">{r.name} <span className="text-xs text-gray-400">({r.email})</span></div>
                      <div className="text-xs font-mono text-gray-500">ID: {r.id}</div>
                    </div>
                    <div className="text-right text-xs text-gray-500">
                      <div>{r.createdAt ? new Date(r.createdAt).toLocaleString() : '-'}</div>
                    </div>
                  </div>
                  <div className="mt-2 text-sm text-gray-700">
                    <div><span className="font-semibold">Listing:</span> {r.listing?.title || '-'} <span className="text-xs font-mono">({r.listing?.id || '-'})</span></div>
                    <div className="mt-1"><span className="font-semibold">Owner:</span> {r.listing?.owner?.email || 'Unassigned'}</div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pagination controls */}
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">Showing {filtered.length === 0 ? 0 : ( (page - 1) * perPage + 1)} - {Math.min(page * perPage, filtered.length)} of {filtered.length}</div>
            <div className="flex items-center gap-2">
              <button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="px-3 py-1 border rounded disabled:opacity-50">Prev</button>
              <div className="text-sm">Page {page} / {pageCount}</div>
              <button disabled={page >= pageCount} onClick={() => setPage(p => Math.min(pageCount, p + 1))} className="px-3 py-1 border rounded disabled:opacity-50">Next</button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayoutAdmin>
  );
}
