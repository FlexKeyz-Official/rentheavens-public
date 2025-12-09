"use client";

import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";
import React from "react";
import { useEffect, useMemo, useState } from "react";
import { Printer } from "lucide-react";

type Owner = {
  id?: string;
  email?: string;
  firstName?: string;
  phone?: string;
};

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
    owner?: Owner | null;
    createdAt?: string | null;
  } | null;
};

export default function AdminReservationsPage() {
  const [reservations, setReservations] = useState<ResvItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [showReceipt, setShowReceipt] = useState(false);
  const [activeResv, setActiveResv] = useState<ResvItem | null>(null);
  const perPage = 10;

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
      {/* Print-only style to hide everything except the receipt modal */}
      <style>{`@media print { body * { visibility: hidden !important; } .admin-receipt-modal, .admin-receipt-modal * { visibility: visible !important; } .admin-receipt-modal { position: absolute !important; left: 0 !important; top: 0 !important; width: 100vw !important; min-width: 0 !important; max-width: 100vw !important; height: auto !important; background: white !important; box-shadow: none !important; z-index: 9999 !important; margin: 0 !important; padding: 0 !important; } }`}</style>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold">Reservations</h1>
        <div className="flex gap-2 items-center">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, email, listing id or title" className="p-2 border rounded w-full md:w-72" />
        </div>
      </div>

      {/* Receipt Modal - matches user receipt UI, print-optimized */}
      {showReceipt && activeResv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40 admin-receipt-modal">
          <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full p-6 relative print:w-full print:max-w-full">
            <button className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 print:hidden" onClick={() => setShowReceipt(false)}>&times;</button>
            {/* Watermark */}
            <div className="absolute inset-0 pointer-events-none z-0">
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-25 transform text-3xl font-extrabold text-gray-300 opacity-9 print:opacity-24 select-none tracking-wider uppercase">
                Rent Heavens
              </span>
              <span className="absolute left-10 top-16 -rotate-16 transform text-3xl font-bold text-gray-300 opacity-6 print:opacity-14 select-none tracking-wide">
                Rent Heavens
              </span>
              <span className="absolute right-14 bottom-16 rotate-14 transform text-5xl font-extrabold text-gray-300 opacity-7 print:opacity-18 select-none tracking-wider">
                Rent Heavens
              </span>
            </div>
            <div className="relative z-10">
              <h2 className="text-2xl font-bold mb-4 pb-3">Reservation Receipt</h2>
              <div className="space-y-3">
                <div><strong>Reservation ID:</strong> <span className="text-pink-600">{activeResv.id}</span></div>
                <div><strong>Name:</strong> {activeResv.name}</div>
                <div><strong>Email:</strong> {activeResv.email}</div>
                <div><strong>Phone:</strong> {activeResv.phone || '-'}</div>
                <div><strong>Listing ID:</strong> {activeResv.listing?.id || '-'}</div>
                <div><strong>Check-in:</strong> {activeResv.checkIn ? new Date(activeResv.checkIn).toLocaleString() : '-'}</div>
                {activeResv.checkOut && <div><strong>Check-out:</strong> {new Date(activeResv.checkOut).toLocaleString()}</div>}
                <div><strong>Guests:</strong> {activeResv.guests ?? '-'}</div>
                <div><strong>Notes:</strong> {activeResv.notes || '-'}</div>
                <div><strong>Reserved At:</strong> {activeResv.createdAt ? new Date(activeResv.createdAt).toLocaleString() : '-'}</div>
                {activeResv.listing?.owner && (
                  <div className="pt-3 border-t mt-3">
                    <h3 className="font-semibold">Host contact</h3>
                    <div><strong>Name:</strong> {activeResv.listing.owner.firstName || activeResv.listing.owner.email}</div>
                    <div><strong>Phone:</strong> {activeResv.listing.owner.phone || '-'}</div>
                    <div><strong>Email:</strong> {activeResv.listing.owner.email || '-'}</div>
                  </div>
                )}
              </div>
              <div className="mt-6 flex gap-2 print:hidden">
                <button
                  onClick={() => setShowReceipt(false)}
                  className="px-4 py-2 rounded-xl bg-white/60 backdrop-blur shadow-sm border hover:bg-white/80 transition"
                >
                  Close
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white shadow hover:bg-indigo-700 transition"
                >
                  Print
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
                      <td className="p-2">
                        <button
                          className="px-2 py-1 bg-gray-100 rounded hover:bg-purple-100 text-purple-700 flex items-center gap-1"
                          onClick={() => { setActiveResv(r); setShowReceipt(true); }}
                        >
                          <Printer size={16} /> View/Print
                        </button>
                      </td>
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
                  <button
                    className="mt-3 px-2 py-1 bg-gray-100 rounded hover:bg-purple-100 text-purple-700 flex items-center gap-1 w-full"
                    onClick={() => { setActiveResv(r); setShowReceipt(true); }}
                  >
                    <Printer size={16} /> View/Print
                  </button>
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
