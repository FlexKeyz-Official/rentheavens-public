"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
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

export default function AdminEditListingPage() {
  const params = useParams();
  const router = useRouter();
  const listingId = params.id as string;
  
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [owners, setOwners] = useState<Owner[]>([]);
  const [ownerFilter, setOwnerFilter] = useState("");
  const [imageEntries, setImageEntries] = useState<ImageEntry[]>([]);
  const [removedImages, setRemovedImages] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchListing();
    fetchCategories();
    fetchOwners();
  }, [listingId]);

  const fetchListing = async () => {
    setLoading(true);
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch(`/api/admin/listings/${listingId}`, {
        method: "GET",
        credentials: "include",
        headers,
      });
      const data = await res.json();
      setListing(data);
      
      // Initialize image entries from existing images
      const entries: ImageEntry[] = (data.images || []).map((img: string) => ({
        type: 'existing' as const,
        url: img,
      }));
      setImageEntries(entries);
      setRemovedImages([]);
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

  const saveListingEdits = async () => {
    if (!listing) return;
    setSaving(true);
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      // Update basic listing fields
      const updateData = {
        title: listing.title,
        description: listing.description,
        location: listing.location,
        price: listing.price,
        categoryId: listing.categoryId || null,
        amenities: listing.amenities || [],
        mapUrl: listing.mapUrl,
        workingDays: listing.workingDays,
        workingHours: listing.workingHours,
        availabilityCount: (listing as any).availabilityCount,
        ownerId: (listing as any).owner?.id || null,
      };

      const res = await fetch(`/api/admin/listings/${listingId}`, {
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

        const res2 = await fetch(`/api/admin/listings/${listingId}/images`, {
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

      alert('Saved successfully');
      router.push('/admin/listings');
    } catch (err: any) {
      console.error('Save error', err);
      alert('Failed to save: ' + (err.message || err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayoutAdmin>
        <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto bg-white p-6 rounded shadow">
            <p>Loading...</p>
          </div>
        </div>
      </DashboardLayoutAdmin>
    );
  }

  if (!listing) {
    return (
      <DashboardLayoutAdmin>
        <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto bg-white p-6 rounded shadow">
            <p>Listing not found.</p>
            <Link href="/admin/listings" className="text-blue-600 hover:underline">Back to Listings</Link>
          </div>
        </div>
      </DashboardLayoutAdmin>
    );
  }

  return (
    <DashboardLayoutAdmin>
      <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto bg-white p-6 rounded shadow">
          {/* Back link */}
          <div className="mb-4">
            <Link href="/admin/listings" className="text-blue-600 hover:underline flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Listings
            </Link>
          </div>

          <h1 className="text-2xl font-bold mb-6">Edit Listing</h1>

          <div className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium mb-1">Title</label>
              <input type="text" value={listing.title || ''} onChange={(e) => setListing({ ...listing, title: e.target.value })} className="w-full p-2 border rounded" />
            </div>

            {/* Location */}
            <div>
              <label className="block text-sm font-medium mb-1">Location</label>
              <input type="text" value={listing.location || ''} onChange={(e) => setListing({ ...listing, location: e.target.value })} className="w-full p-2 border rounded" />
            </div>

            {/* Price */}
            <div>
              <label className="block text-sm font-medium mb-1">Price (GH₵)</label>
              <input type="number" value={listing.price ?? 0} onChange={(e) => setListing({ ...listing, price: parseFloat(e.target.value) })} className="w-full p-2 border rounded" />
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <select value={(listing as any).categoryId ?? ''} onChange={(e) => setListing({ ...listing, categoryId: e.target.value || null, category: categories.find((c: Category) => c.id === e.target.value) || null })} className="w-full p-2 border rounded">
                <option value="">(None)</option>
                {categories.map((cat: Category) => (<option key={cat.id} value={cat.id}>{cat.name}</option>))}
              </select>
            </div>

            {/* Map URL */}
            <div>
              <label className="block text-sm font-medium mb-1">Map URL (embed)</label>
              <input type="text" value={listing.mapUrl || ''} onChange={(e) => setListing({ ...listing, mapUrl: e.target.value })} placeholder="https://www.google.com/maps/embed?..." className="w-full p-2 border rounded" />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea value={listing.description || ''} onChange={(e) => setListing({ ...listing, description: e.target.value })} className="w-full p-2 border rounded" rows={4} />
            </div>

            {/* Amenities */}
            <div>
              <label className="block text-sm font-medium mb-1">Amenities</label>
              <div className="flex gap-2 mb-2 flex-wrap">
                {(listing.amenities || []).map((a: string, i: number) => (
                  <span key={i} className="px-2 py-1 bg-gray-100 text-sm rounded flex items-center gap-2">
                    {a}
                    <button type="button" onClick={() => setListing({ ...listing, amenities: (listing.amenities || []).filter((_: any, idx: number) => idx !== i) })} className="text-xs text-red-500">×</button>
                  </span>
                ))}
              </div>
              <input placeholder="Add amenity and press Enter" onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  const val = (e.currentTarget as HTMLInputElement).value.trim().replace(/,$/, '');
                  if (val) {
                    setListing({ ...listing, amenities: Array.from(new Set([...(listing.amenities || []), val])) });
                    (e.currentTarget as HTMLInputElement).value = '';
                  }
                }
              }} className="w-full p-2 border rounded" />
            </div>

            {/* Working Days */}
            <div>
              <label className="block text-sm font-medium mb-1">Working Days</label>
              <input type="text" value={listing.workingDays || ''} onChange={(e) => setListing({ ...listing, workingDays: e.target.value })} className="w-full p-2 border rounded" />
            </div>

            {/* Working Hours */}
            <div>
              <label className="block text-sm font-medium mb-1">Working Hours</label>
              <input type="text" value={listing.workingHours || ''} onChange={(e) => setListing({ ...listing, workingHours: e.target.value })} className="w-full p-2 border rounded" />
            </div>

            {/* Availability Count */}
            <div>
              <label className="block text-sm font-medium mb-1">Availability (count)</label>
              <input type="number" value={(listing as any).availabilityCount ?? 1} onChange={(e) => setListing({ ...listing, availabilityCount: parseInt(e.target.value || '0') })} className="w-full p-2 border rounded" min={0} />
            </div>

            {/* Owner searchable select */}
            <div>
              <label className="block text-sm font-medium mb-1">Owner (landlord/admin)</label>
              <input value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)} placeholder="Filter owners by email" className="w-full p-2 border rounded mb-2" />
              <select value={(listing as any).owner?.id || ''} onChange={(e) => setListing({ ...listing, owner: { id: e.target.value, email: owners.find((o: Owner) => o.id === e.target.value)?.email } })} className="w-full p-2 border rounded">
                <option value="">(Unassigned)</option>
                {owners.filter((o: Owner) => o.email.toLowerCase().includes(ownerFilter.toLowerCase())).map((o: Owner) => (<option key={o.id} value={o.id}>{o.email} — {o.role}</option>))}
              </select>
            </div>

            {/* Images - unlimited uploads like landlord form */}
            <div>
              <label className="block text-sm font-medium mb-1">Images (drag to reorder, first = main)</label>
              <div className="mt-2 grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
                {imageEntries.map((entry, idx) => (
                  <div 
                    key={entry.url} 
                    className={`relative w-full h-24 rounded overflow-hidden border-2 ${idx === 0 ? 'border-green-500' : 'border-gray-200'} bg-gray-50`} 
                    draggable 
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', String(idx))} 
                    onDragOver={(e) => e.preventDefault()} 
                    onDrop={(e) => {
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
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={entry.url} alt={`img-${idx}`} className="w-full h-full object-cover" />
                    {idx === 0 && (
                      <span className="absolute top-1 left-1 bg-green-500 text-white text-xs px-1 rounded">Main</span>
                    )}
                    <span className="absolute bottom-1 left-1 bg-black/50 text-white text-xs px-1 rounded">{idx + 1}</span>
                    <button type="button" onClick={() => {
                      if (entry.type === 'existing') {
                        setRemovedImages((prev) => prev.includes(entry.url) ? prev.filter((x) => x !== entry.url) : [...prev, entry.url]);
                      }
                      setImageEntries((prev) => prev.filter((_, i) => i !== idx));
                      if (entry.type === 'new' && entry.url) { try { URL.revokeObjectURL(entry.url); } catch {} }
                    }} className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600">×</button>
                  </div>
                ))}

                {/* Upload button - always available */}
                <label className="h-24 w-full rounded overflow-hidden border-2 border-dashed border-gray-300 bg-gray-50 flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span className="text-xs text-gray-500">{imageEntries.length === 0 ? 'Add Image' : `Add (${imageEntries.length})`}</span>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
                    const f = e.target.files ? e.target.files[0] : undefined;
                    if (!f) return;
                    const preview = URL.createObjectURL(f);
                    setImageEntries((prev) => [...prev, { type: 'new' as const, file: f, url: preview }]);
                    e.currentTarget.value = '';
                  }} />
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-3 mt-6">
            <Link href="/admin/listings" className="px-4 py-2 bg-gray-100 rounded hover:bg-gray-200">Cancel</Link>
            <button onClick={saveListingEdits} disabled={saving} className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </DashboardLayoutAdmin>
  );
}
