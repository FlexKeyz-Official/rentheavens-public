"use client";

import { useEffect, useState, useRef } from "react";
import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";
import CreateListingForm from '@/components/CreateListingForm';

interface Listing {
  id: string;
  title: string;
  location: string;
  price: number;
  pricePeriod?: string | null;
  status: string;
  user?: { email?: string } | null;
  category?: { id: string; name: string } | null;
  categoryId?: string | null;
  description?: string;
  amenities?: string[];
  workingDays?: string;
  workingHours?: string;
  mapUrl?: string;
  images?: string[];
  image?: string;
  availabilityCount?: number;
  owner?: { id: string; email?: string } | null;
}

interface ImageEntry {
  type: 'existing' | 'new';
  url: string;
  file?: File;
}

interface Category {
  id: string;
  name: string;
}

interface Owner {
  id: string;
  email: string;
  role: string;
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
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [owners, setOwners] = useState<Owner[]>([]);
  const [ownerFilter, setOwnerFilter] = useState("");
  const [imageEntries, setImageEntries] = useState<ImageEntry[]>([]);
  const [removedImages, setRemovedImages] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tabs: ("PENDING" | "APPROVED" | "REJECTED")[] = ["PENDING", "APPROVED", "REJECTED"];

  useEffect(() => {
    fetchListings(activeTab);
    fetchCategories();
    fetchOwners();
  }, []);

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

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/categories");
      const data = await res.json();
      setCategories(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchOwners = async () => {
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = {};
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch("/api/admin/users", {
        method: "GET",
        credentials: "include",
        headers,
      });
      const data = await res.json();
      setOwners(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const openEdit = async (id: string) => {
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch(`/api/admin/listings/${id}`, {
        method: "GET",
        credentials: "include",
        headers,
      });
      const data = await res.json();
      setEditingListing(data);
      
      // Initialize image entries from existing images
      const entries: ImageEntry[] = (data.images || []).map((img: string) => ({
        type: 'existing' as const,
        url: img,
      }));
      setImageEntries(entries);
      setRemovedImages([]);
    } catch (err) {
      console.error(err);
    }
  };

  const saveListingEdits = async (id: string) => {
    if (!editingListing) return;
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      // Update basic listing fields
      const updateData = {
        title: editingListing.title,
        description: editingListing.description,
        location: editingListing.location,
        price: editingListing.price,
        categoryId: editingListing.categoryId || null,
        amenities: editingListing.amenities || [],
        mapUrl: editingListing.mapUrl,
        workingDays: editingListing.workingDays,
        workingHours: editingListing.workingHours,
        availabilityCount: (editingListing as any).availabilityCount,
        ownerId: (editingListing as any).owner?.id || null,
      };

      const res = await fetch(`/api/admin/listings/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers,
        body: JSON.stringify(updateData),
      });

      if (!res.ok) throw new Error("Failed to update listing");

      // Update images if any new ones or removals
      if (imageEntries.length > 0 || removedImages.length > 0) {
        const fd = new FormData();
        
        // Add new files in order
        imageEntries.forEach((entry) => {
          if (entry.type === 'new' && entry.file) {
            fd.append('images', entry.file);
          }
        });

        // Add removed image URLs
        removedImages.forEach((url) => {
          fd.append('remove[]', url);
        });

        const headers2: Record<string, string> = {};
        if (clientToken) headers2["Authorization"] = `Bearer ${clientToken}`;

        const res2 = await fetch(`/api/admin/listings/${id}/images`, {
          method: "PATCH",
          credentials: "include",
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
      <div className="flex justify-end mb-4">
        <button onClick={() => setEditingListing({} as any)} className="px-3 py-1 bg-green-600 text-white rounded">Create Listing</button>
      </div>
      <h1 className="text-2xl font-bold mb-6">Manage Listings</h1>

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

      {/* Create Listing Modal */}
      {editingListing !== null && Object.keys(editingListing).length === 0 && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="w-full max-w-3xl bg-white rounded p-6 overflow-y-auto max-h-[90vh]">
            <h3 className="text-lg font-bold mb-4">Create Listing (Admin)</h3>
            <CreateListingForm onSaved={() => { setEditingListing(null); fetchListings(activeTab); alert('Listing created'); }} />
            <div className="flex justify-end mt-4">
              <button onClick={() => setEditingListing(null)} className="px-4 py-2 bg-gray-100 rounded">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Listing Modal */}
      {editingListing && Object.keys(editingListing).length > 0 && (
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
                <select value={(editingListing as any).categoryId ?? ''} onChange={(e) => setEditingListing({ ...editingListing, categoryId: e.target.value || null, category: categories.find((c: Category) => c.id === e.target.value) || null })} className="w-full p-2 border rounded">
                  <option value="">(None)</option>
                  {categories.map((cat: Category) => (<option key={cat.id} value={cat.id}>{cat.name}</option>))}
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
                <select value={(editingListing as any).owner?.id || ''} onChange={(e) => setEditingListing({ ...editingListing, owner: { id: e.target.value, email: owners.find((o: Owner) => o.id === e.target.value)?.email } })} className="w-full p-2 border rounded">
                  <option value="">(Unassigned)</option>
                  {owners.filter((o: Owner) => o.email.toLowerCase().includes(ownerFilter.toLowerCase())).map((o: Owner) => (<option key={o.id} value={o.id}>{o.email} — {o.role}</option>))}
                </select>
              </div>

              {/* Images */}
              <div>
                <label className="block text-sm font-medium mb-1">Images (one-by-one, drag to reorder)</label>
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {imageEntries.length === 0 ? (
                    <div onClick={() => fileInputRef.current?.click()} className="h-20 rounded border-dashed border-2 border-gray-300 flex items-center justify-center cursor-pointer text-gray-500">
                      <div className="text-center">
                        <div className="text-lg">📷</div>
                        <div className="text-xs">Upload</div>
                      </div>
                    </div>
                  ) : (
                    imageEntries.map((entry, idx) => (
                      <div key={idx} className="relative w-full h-20 rounded overflow-hidden border bg-gray-50" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', String(idx))} onDragOver={(e) => e.preventDefault()} onDrop={(e) => {
                        e.preventDefault();
                        const src = Number(e.dataTransfer.getData('text/plain'));
                        if (!isNaN(src)) {
                          setImageEntries((prev) => {
                            const next = [...prev];
                            const [it] = next.splice(src, 1);
                            next.splice(idx, 0, it);
                            return next;
                          });
                        }
                      }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={entry.url} alt={`img-${idx}`} className="w-full h-full object-cover" />
                        <button type="button" onClick={() => {
                          if (entry.type === 'existing') {
                            setRemovedImages((prev) => prev.includes(entry.url) ? prev.filter((x) => x !== entry.url) : [...prev, entry.url]);
                          }
                          setImageEntries((prev) => prev.filter((_, i) => i !== idx));
                          if (entry.type === 'new' && entry.url) { try { URL.revokeObjectURL(entry.url); } catch {} }
                        }} className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs">×</button>

                        {idx === imageEntries.length - 1 && imageEntries.length < 10 && (
                          <button type="button" onClick={() => fileInputRef.current?.click()} className="absolute bottom-1 right-1 bg-white bg-opacity-80 rounded-full p-1 text-sm">+</button>
                        )}
                      </div>
                    ))
                  )}

                  {imageEntries.length > 0 && imageEntries.length < 10 && (
                    <div onClick={() => fileInputRef.current?.click()} className="w-full h-20 rounded border-dashed border-2 border-gray-300 flex items-center justify-center cursor-pointer text-gray-500">
                      <div className="text-center">
                        <div className="text-lg">➕</div>
                        <div className="text-xs">Add</div>
                      </div>
                    </div>
                  )}
                </div>

                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
                  const f = e.target.files ? e.target.files[0] : undefined;
                  if (!f) return;
                  const preview = URL.createObjectURL(f);
                  setImageEntries((prev) => [...prev, { type: 'new' as const, file: f, url: preview }].slice(0, 10));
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
