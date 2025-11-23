"use client";

import { useEffect, useState } from "react";
import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";

interface Listing {
  id: string;
  title: string;
  location: string;
  price: number;
  pricePeriod?: string | null;
  status: string;
  user: { email: string };
}

function mapPricePeriod(period?: string) {
  if (!period) return undefined;
  const p = period.toUpperCase();
  switch (p) {
    case 'PER_MONTH':
    case 'MONTHLY':
      return 'month';
    case 'ANNUALLY':
    case 'YEARLY':
      return 'year';
    case 'WEEKLY':
      return 'week';
    case 'DAILY':
      return 'day';
    default:
      return period.toLowerCase();
  }
}

const tabs = ["PENDING", "APPROVED", "REJECTED"];

export default function AdminListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"PENDING" | "APPROVED" | "REJECTED">("PENDING");
  const [editingListing, setEditingListing] = useState<any | null>(null);
  const [removedImages, setRemovedImages] = useState<string[]>([]);
  const [addedFilesForEdit, setAddedFilesForEdit] = useState<File[]>([]);
  const [addedPreviewsForEdit, setAddedPreviewsForEdit] = useState<string[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);

  const fetchListings = async (status: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/listings?status=${status}`);
      const data = await res.json();
      setListings(data.listings || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // load categories for the edit form
    (async () => {
      try {
        const res = await fetch('/api/categories');
        if (!res.ok) return;
        const data = await res.json();
        setCategories(data.categories || []);
      } catch (e) {
        console.warn('Failed to load categories', e);
      }
    })();
  }, []);

  const openEdit = async (id: string) => {
    try {
      const res = await fetch(`/api/listings/${id}`);
      if (!res.ok) return alert('Failed to load listing');
      const data = await res.json();
      const listing = data.listing;
      // normalize some fields for the edit form
      setEditingListing({
        ...listing,
        categoryId: listing?.category?.id ?? listing?.categoryId ?? null,
      });
      setRemovedImages([]);
      setAddedFilesForEdit([]);
      setAddedPreviewsForEdit([]);
    } catch (err) {
      console.error(err);
      alert('Failed to load listing');
    }
  };

  const getAuthHeaders = () => {
    const clientToken = typeof window !== 'undefined' ? localStorage.getItem('rh_token_client') : null;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (clientToken) headers['Authorization'] = `Bearer ${clientToken}`;
    return headers;
  };

  const saveListingEdits = async (id: string) => {
    if (!editingListing) return;
    try {
      // send JSON update for text fields (no files)
      const { images, image, imagesFolder, ...payload } = editingListing;
      const headers = getAuthHeaders();
      const res = await fetch(`/api/admin/listings/${id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers,
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(body || 'Failed to save listing');
      }

      // If images were removed or new files added, submit to images endpoint
      if (removedImages.length > 0 || addedFilesForEdit.length > 0) {
        const fd = new FormData();
        removedImages.forEach((r) => fd.append('remove[]', r));
        addedFilesForEdit.forEach((f) => fd.append('images', f));
        const token = typeof window !== 'undefined' ? localStorage.getItem('rh_token_client') : null;
        const headers2: Record<string, string> = {};
        if (token) headers2['Authorization'] = `Bearer ${token}`;
        const res2 = await fetch(`/api/admin/listings/${id}/images`, {
          method: 'PATCH',
          credentials: 'include',
          headers: headers2,
          body: fd,
        });
        if (!res2.ok) {
          const text = await res2.text();
          throw new Error(text || 'Failed to update images');
        }
      }

      // refresh
      setEditingListing(null);
      fetchListings(activeTab);
      alert('Saved successfully');
    } catch (err: any) {
      console.error('Save error', err);
      alert('Failed to save: ' + (err.message || err));
    }
  };

  useEffect(() => {
    fetchListings(activeTab);
  }, [activeTab]);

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
      <h1 className="text-2xl font-bold mb-6">Manage Listings</h1>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`px-4 py-2 rounded-lg font-medium ${
              activeTab === tab ? "bg-purple-600 text-white" : "bg-gray-200 text-gray-700"
            }`}
          >
            {tab.charAt(0) + tab.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <p>Loading...</p>
      ) : listings.length === 0 ? (
        <p>No listings found.</p>
      ) : (
        <table className="w-full table-auto border-collapse">
          <thead>
            <tr className="bg-gray-200">
              <th className="px-4 py-2 border">Title</th>
              <th className="px-4 py-2 border">Location</th>
              <th className="px-4 py-2 border">Price</th>
              <th className="px-4 py-2 border">User</th>
              {activeTab === "PENDING" && <th className="px-4 py-2 border">Actions</th>}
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
                {activeTab === "PENDING" && (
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
                        <button
                          className="px-3 py-1 bg-blue-600 text-white rounded"
                          onClick={() => openEdit(listing.id)}
                        >
                          Edit
                        </button>
                      </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}

          {/* Edit Modal */}
          {editingListing && (
            <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
              <div className="w-full max-w-2xl bg-white rounded p-6">
                <h3 className="text-lg font-bold mb-4">Edit Listing</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Title</label>
                    <input type="text" value={editingListing.title || ''} onChange={(e) => setEditingListing({...editingListing, title: e.target.value})} className="w-full p-2 border rounded" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Location</label>
                    <input type="text" value={editingListing.location || ''} onChange={(e) => setEditingListing({...editingListing, location: e.target.value})} className="w-full p-2 border rounded" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Price (GH₵)</label>
                    <input type="number" value={editingListing.price ?? 0} onChange={(e) => setEditingListing({...editingListing, price: parseFloat(e.target.value)})} className="w-full p-2 border rounded" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Category</label>
                    <select value={editingListing.categoryId ?? ''} onChange={(e) => setEditingListing({...editingListing, categoryId: e.target.value || null, category: categories.find(c => c.id === e.target.value) || null})} className="w-full p-2 border rounded">
                      <option value="">(None)</option>
                      {categories.map(cat => (<option key={cat.id} value={cat.id}>{cat.name}</option>))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Map URL (embed)</label>
                    <input type="text" value={editingListing.mapUrl || ''} onChange={(e) => setEditingListing({...editingListing, mapUrl: e.target.value})} placeholder="https://www.google.com/maps/embed?..." className="w-full p-2 border rounded" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Images</label>
                    <div className="flex gap-2 mb-2">
                      {(editingListing as any)?.images?.length ? (
                        (editingListing as any).images.map((img: string, idx: number) => {
                          const removed = removedImages.includes(img);
                          return (
                            <div key={idx} className="relative w-20 h-14 rounded overflow-hidden border">
                              <img src={img} alt={`img-${idx}`} className={`w-full h-full object-cover ${removed ? 'opacity-40' : ''}`} />
                              <button type="button" onClick={() => setRemovedImages(prev => prev.includes(img) ? prev.filter(x => x !== img) : [...prev, img])} className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs">{removed ? '↺' : '×'}</button>
                            </div>
                          );
                        })
                      ) : (
                        <div className="text-sm text-gray-500">No uploaded images</div>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Add Images</label>
                      <input type="file" accept="image/*" multiple onChange={(e) => {
                        const files = e.target.files ? Array.from(e.target.files).slice(0,10) : [];
                        setAddedFilesForEdit(files);
                        addedPreviewsForEdit.forEach(u=>{try{URL.revokeObjectURL(u)}catch{}});
                        const urls = files.map(f=>URL.createObjectURL(f));
                        setAddedPreviewsForEdit(urls);
                      }} />
                      {addedPreviewsForEdit.length > 0 && (
                        <div className="mt-2 flex gap-2">
                          {addedPreviewsForEdit.map((p,i)=> (
                            <div key={i} className="w-20 h-14 rounded overflow-hidden border"><img src={p} className="w-full h-full object-cover"/></div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end space-x-3 mt-6">
                  <button onClick={() => setEditingListing(null)} className="px-4 py-2 bg-gray-100 rounded hover:bg-gray-200">Cancel</button>
                  <button onClick={() => saveListingEdits(editingListing.id)} className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600">Save Changes</button>
                </div>
              </div>
            </div>
          )}
    </DashboardLayoutAdmin>
  );
}
