"use client";

import { useEffect, useState, useRef } from "react";
import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";

interface Listing {
  id: string;
  title: string;
  location: string;
  price: number;
  pricePeriod?: string | null;
  status: string;
  // user may be missing for unassigned listings
  user?: { email?: string } | null;
  category?: { id: string; name: string } | null;
  // allow categoryId when editing (set in openEdit)
  categoryId?: string | null;
  description?: string;
  amenities?: string[];
  workingDays?: string;
  workingHours?: string;
  mapUrl?: string;
  images?: string[];
  image?: string;
  // optional helper used by admin image handling
  imagesFolder?: string | null;
  availabilityCount?: number;
  owner?: { id?: string; email?: string; role?: string } | null;
}

function mapPricePeriod(period?: string) {
  if (!period) return undefined;
  const p = period.toUpperCase();
  switch (p) {
    case 'PER_MONTH':
    case 'MONTHLY':
      return 'month';
    case 'PER_NIGHT':
      return 'night';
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
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [removedImages, setRemovedImages] = useState<string[]>([]);
  // unified image entries for edit modal: preserves order and supports drag-drop
  const [imageEntries, setImageEntries] = useState<Array<{ type: 'existing' | 'new'; url?: string; file?: File }>>([]);
  const [dragIndexEdit, setDragIndexEdit] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [owners, setOwners] = useState<{ id: string; email: string; role: string }[]>([]);
  const [ownerFilter, setOwnerFilter] = useState("");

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
      const res = await fetch(`/api/admin/listings/${id}`);
      if (!res.ok) return alert('Failed to load listing');
      const data = await res.json();
      const listing = data.listing;
      setEditingListing({
        ...listing,
        categoryId: listing?.category?.id ?? listing?.categoryId ?? null,
      } as Listing);
      // load owners (admins + landlords) for owner selection
      try {
        const ru = await fetch('/api/admin/users');
        if (ru.ok) {
          const ud = await ru.json();
          const filtered = (ud.users || []).filter((u: any) => u.role === 'LANDLORD' || u.role === 'ADMIN');
          setOwners(filtered.map((u: any) => ({ id: u.id, email: u.email, role: u.role })));
        }
      } catch (e) {
        console.warn('Failed to load owners', e);
      }
      setRemovedImages([]);
      // prepare ordered image entries from listing (image first)
      const existing = [listing.image, ...(listing.images || [])].filter(Boolean) as string[];
      setImageEntries(existing.map((u) => ({ type: 'existing' as const, url: u })));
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
      const { images, image, imagesFolder, owner, ...payload } = editingListing as any;
      // Include availabilityCount explicitly if present
      if (typeof (editingListing as any).availabilityCount === 'number') {
        payload.availabilityCount = (editingListing as any).availabilityCount;
      }
      // If owner selected, send userId for server-side connect
      if (owner && typeof owner.id === 'string' && owner.id) {
        payload.userId = owner.id;
      }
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

      if (removedImages.length > 0 || imageEntries.some(e=>e.type === 'new')) {
        const fd = new FormData();
        removedImages.forEach((r) => fd.append('remove[]', r));
        // append new files in current entry order
        for (const entry of imageEntries) {
          if (entry.type === 'new' && entry.file) fd.append('images', entry.file as File);
        }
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
                    <button className="px-3 py-1 bg-green-600 text-white rounded" onClick={() => handleAction(listing.id, "APPROVED")}>Approve</button>
                    <button className="px-3 py-1 bg-red-600 text-white rounded" onClick={() => handleAction(listing.id, "REJECTED")}>Reject</button>
                    <button className="px-3 py-1 bg-blue-600 text-white rounded" onClick={() => openEdit(listing.id)}>Edit</button>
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
          <div className="w-full max-w-2xl bg-white rounded p-6 overflow-y-auto max-h-[90vh]">
            <h3 className="text-lg font-bold mb-4">Edit Listing</h3>
            <div className="space-y-4">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input type="text" value={editingListing.title || ''} onChange={(e) => setEditingListing({ ...editingListing, title: e.target.value })} className="w-full p-2 border rounded" />
              </div>
              {/* Location */}
              <div>
                <label className="block text-sm font-medium mb-1">Location</label>
                <input type="text" value={editingListing.location || ''} onChange={(e) => setEditingListing({ ...editingListing, location: e.target.value })} className="w-full p-2 border rounded" />
              </div>
              {/* Price */}
              <div>
                <label className="block text-sm font-medium mb-1">Price (GH₵)</label>
                <input type="number" value={editingListing.price ?? 0} onChange={(e) => setEditingListing({ ...editingListing, price: parseFloat(e.target.value) })} className="w-full p-2 border rounded" />
              </div>
              {/* Category */}
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select value={(editingListing as any).categoryId ?? ''} onChange={(e) => setEditingListing({ ...editingListing, categoryId: e.target.value || null, category: categories.find(c => c.id === e.target.value) || null })} className="w-full p-2 border rounded">
                  <option value="">(None)</option>
                  {categories.map(cat => (<option key={cat.id} value={cat.id}>{cat.name}</option>))}
                </select>
              </div>
              {/* Map URL */}
              <div>
                <label className="block text-sm font-medium mb-1">Map URL (embed)</label>
                <input type="text" value={editingListing.mapUrl || ''} onChange={(e) => setEditingListing({ ...editingListing, mapUrl: e.target.value })} placeholder="https://www.google.com/maps/embed?..." className="w-full p-2 border rounded" />
              </div>
              {/* Description */}
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea value={editingListing.description || ''} onChange={(e) => setEditingListing({ ...editingListing, description: e.target.value })} className="w-full p-2 border rounded" />
              </div>
              {/* Amenities */}
              <div>
                <label className="block text-sm font-medium mb-1">Amenities</label>
                <div className="flex gap-2 mb-2 flex-wrap">
                  {(editingListing.amenities || []).map((a: string, i: number) => (
                    <span key={i} className="px-2 py-1 bg-gray-100 text-sm rounded flex items-center gap-2">
                      {a}
                      <button type="button" onClick={() => setEditingListing({ ...editingListing, amenities: (editingListing.amenities || []).filter((_: any, idx: number) => idx !== i) })} className="text-xs text-red-500">×</button>
                    </span>
                  ))}
                </div>
                <input placeholder="Add amenity and press Enter" onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    const val = (e.currentTarget as HTMLInputElement).value.trim().replace(/,$/, '');
                    if (val) {
                      setEditingListing({ ...editingListing, amenities: Array.from(new Set([...(editingListing.amenities || []), val])) });
                      (e.currentTarget as HTMLInputElement).value = '';
                    }
                  }
                }} className="w-full p-2 border rounded" />
              </div>
              {/* Working Days */}
              <div>
                <label className="block text-sm font-medium mb-1">Working Days</label>
                <input type="text" value={editingListing.workingDays || ''} onChange={(e) => setEditingListing({ ...editingListing, workingDays: e.target.value })} className="w-full p-2 border rounded" />
              </div>
              {/* Working Hours */}
              <div>
                <label className="block text-sm font-medium mb-1">Working Hours</label>
                <input type="text" value={editingListing.workingHours || ''} onChange={(e) => setEditingListing({ ...editingListing, workingHours: e.target.value })} className="w-full p-2 border rounded" />
              </div>
              {/* Availability Count */}
              <div>
                <label className="block text-sm font-medium mb-1">Availability (count)</label>
                <input type="number" value={(editingListing as any).availabilityCount ?? 1} onChange={(e) => setEditingListing({ ...editingListing, availabilityCount: parseInt(e.target.value || '0') })} className="w-full p-2 border rounded" min={0} />
              </div>
              {/* Owner searchable select */}
              <div>
                <label className="block text-sm font-medium mb-1">Owner (landlord/admin)</label>
                <input value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)} placeholder="Filter owners by email" className="w-full p-2 border rounded mb-2" />
                <select value={(editingListing as any).owner?.id || ''} onChange={(e) => setEditingListing({ ...editingListing, owner: { id: e.target.value, email: owners.find(o=>o.id===e.target.value)?.email } })} className="w-full p-2 border rounded">
                  <option value="">(Unassigned)</option>
                  {owners.filter(o => o.email.toLowerCase().includes(ownerFilter.toLowerCase())).map(o => (<option key={o.id} value={o.id}>{o.email} — {o.role}</option>))}
                </select>
              </div>
              {/* Images */}
              <div>
                <label className="block text-sm font-medium mb-1">Images (one-by-one, drag to reorder)</label>
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {imageEntries.map((entry, idx) => (
                    <div key={idx} className="relative w-full h-20 rounded overflow-hidden border bg-gray-50" draggable onDragStart={(e)=>{ e.dataTransfer.setData('text/plain', String(idx)); setDragIndexEdit(idx); }} onDragOver={(e)=>e.preventDefault()} onDrop={(e)=>{
                      e.preventDefault();
                      const src = Number(e.dataTransfer.getData('text/plain'));
                      if (!isNaN(src)) {
                        setImageEntries((prev)=>{
                          const next = [...prev];
                          const [it] = next.splice(src,1);
                          next.splice(idx,0,it);
                          return next;
                        });
                      }
                      setDragIndexEdit(null);
                    }}>
                      <img src={entry.url} alt={`img-${idx}`} className="w-full h-full object-cover" />
                      <button type="button" onClick={()=>{
                        if (entry.type === 'existing' && entry.url) {
                          setRemovedImages(prev => prev.includes(entry.url!) ? prev.filter(x=>x!==entry.url) : [...prev, entry.url!]);
                        }
                        // remove from entries list
                        setImageEntries(prev => prev.filter((_,i)=>i!==idx));
                        // revoke preview for new entries
                        if (entry.type === 'new' && entry.url) { try{ URL.revokeObjectURL(entry.url); }catch{} }
                      }} className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs">×</button>

                      {/* Show + add on the last image */}
                      {idx === imageEntries.length - 1 && imageEntries.length < 10 && (
                        <button type="button" onClick={() => fileInputRef.current?.click()} className="absolute bottom-1 right-1 bg-white bg-opacity-80 rounded-full p-1 text-sm">+</button>
                      )}
                    </div>
                  ))}

                  {/* Add tile when there are fewer than 10 images */}
                  {imageEntries.length < 10 && (
                    <div onClick={() => fileInputRef.current?.click()} className="w-full h-20 rounded border-dashed border-2 border-gray-300 flex items-center justify-center cursor-pointer text-gray-500">
                      <div className="text-center">
                        <div className="text-lg">📷</div>
                        <div className="text-xs">Add image</div>
                      </div>
                    </div>
                  )}
                </div>

                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e)=>{
                  const f = e.target.files ? e.target.files[0] : undefined;
                  if (!f) return;
                  const preview = URL.createObjectURL(f);
                  setImageEntries(prev => [...prev, { type: 'new' as const, file: f, url: preview }].slice(0,10));
                  e.currentTarget.value = '';
                }} />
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
