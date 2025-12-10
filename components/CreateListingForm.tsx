"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CreateListingForm({ defaultValues = {} as any, onSaved }: { defaultValues?: any; onSaved?: (listing: any) => void }) {
  const router = useRouter();
  const [title, setTitle] = useState(defaultValues.title || "");
  const [price, setPrice] = useState(defaultValues.price ?? "");
  const [pricePeriod, setPricePeriod] = useState(defaultValues.pricePeriod || "PER_MONTH");
  const [ownerEmail, setOwnerEmail] = useState(defaultValues.ownerEmail || "");
  const [mapUrl, setMapUrl] = useState(defaultValues.mapUrl || "");
  const [description, setDescription] = useState(defaultValues.description || "");
  const [amenities, setAmenities] = useState<string[]>(defaultValues.amenities || []);
  const [amenityInput, setAmenityInput] = useState("");
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(defaultValues.categoryId ?? null);

  // Location selects
  const [locations, setLocations] = useState<any[]>([]);
  const [selCountry, setSelCountry] = useState("");
  const [selCity, setSelCity] = useState("");
  const [selTown, setSelTown] = useState("");
  const [locationStr, setLocationStr] = useState(defaultValues.location || "");

  const [workingDays, setWorkingDays] = useState(defaultValues.workingDays || "");
  const [workingHours, setWorkingHours] = useState(defaultValues.workingHours || "");
  const [files, setFiles] = useState<File[]>([]);
  // imageSlots: ordered array of image slots (unlimited); each slot is { file?, preview? }
  const [imageSlots, setImageSlots] = useState<Array<{ file?: File; preview?: string }>>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [availabilityCount, setAvailabilityCount] = useState<number>(defaultValues.availabilityCount ?? 1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // load categories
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

    // load locations
    (async () => {
      try {
        const res = await fetch('/api/locations');
        if (!res.ok) return;
        const data = await res.json();
        const items = Array.isArray(data) ? data : data.locations || [];
        setLocations(items);
      } catch (e) {
        console.warn('Failed to fetch locations', e);
      }
    })();
  }, []);

  const handleAmenityKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const v = amenityInput.trim().replace(/,$/, '');
      if (v) {
        setAmenities((a) => Array.from(new Set([...a, v])));
        setAmenityInput('');
      }
    }
  };

  const handleAddLocation = async () => {
    const country = selCountry.trim();
    const city = selCity.trim();
    const town = selTown.trim();
    if (!country || !city || !town) return alert('Please select country, city and town');
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('rh_token_client') : null;
      const headers: Record<string,string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch('/api/locations', { method: 'POST', headers, body: JSON.stringify({ country, city, town }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.location) {
        setLocations((prev) => [...prev, data.location]);
        setLocationStr(`${data.location.country}, ${data.location.city}, ${data.location.town}`);
        setSelCountry(data.location.country);
        setSelCity(data.location.city);
        setSelTown(data.location.town);
      } else {
        // fallback: set concatenated string
        setLocationStr(`${country}, ${city}, ${town}`);
      }
    } catch (e) {
      console.error('Failed adding location', e);
      setLocationStr(`${country}, ${city}, ${town}`);
    }
  };

  const handleClearLocation = () => {
    setSelCountry('');
    setSelCity('');
    setSelTown('');
    setLocationStr('');
  };

  const handleSlotFileChange = (index: number, f?: File) => {
    setImageSlots((prev) => {
      const next = [...prev];
      // ensure length
      while (next.length < index + 1) next.push({});
      // revoke previous preview if exists
      const prevPreview = next[index]?.preview;
      if (prevPreview) {
        try { URL.revokeObjectURL(prevPreview); } catch {};
      }
      if (!f) {
        next[index] = {};
      } else {
        next[index] = { file: f, preview: URL.createObjectURL(f) };
      }
      return next;
    });
  };

  const addNewSlotWithFile = (f: File) => {
    setImageSlots((prev) => {
      return [...prev, { file: f, preview: URL.createObjectURL(f) }];
    });
  };

  const handleSlotDragStart = (e: React.DragEvent, idx: number) => {
    setDragIndex(idx);
    e.dataTransfer.setData('text/plain', String(idx));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleSlotDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleSlotDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    const src = Number(e.dataTransfer.getData('text/plain'));
    if (isNaN(src)) return;
    setImageSlots((prev) => {
      const next = [...prev];
      const [item] = next.splice(src, 1);
      next.splice(targetIndex, 0, item || {});
      return next;
    });
    setDragIndex(null);
  };

  const removeSlot = (index: number) => {
    setImageSlots((prev) => {
      const next = [...prev];
      const removed = next.splice(index, 1)[0];
      if (removed?.preview) {
        try { URL.revokeObjectURL(removed.preview); } catch {}
      }
      return next;
    });
  };

  const resetForm = () => {
    setTitle(''); setPrice(''); setPricePeriod('PER_MONTH'); setOwnerEmail(''); setMapUrl(''); setDescription(''); setAmenities([]); setAmenityInput(''); setCategoryId(null); setSelCountry(''); setSelCity(''); setSelTown(''); setLocationStr(''); setWorkingDays(''); setWorkingHours(''); setFiles([]); setAvailabilityCount(1); setError('');
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError('');
    // Determine effective location from either the free-form string or the selected country/city/town
    const effectiveLocation = (locationStr && String(locationStr).trim())
      ? String(locationStr).trim()
      : (selCountry && selCity && selTown) ? `${selCountry}, ${selCity}, ${selTown}` : '';

    // Client-side validation for required fields to avoid server errors
    if (!title || String(title).trim() === '') {
      setError('Title is required');
      setLoading(false);
      return;
    }
    if (!price || Number(price) <= 0) {
      setError('Price must be a positive number');
      setLoading(false);
      return;
    }
    if (!effectiveLocation) {
      setError('Location is required');
      setLoading(false);
      return;
    }
    try {
      // Use multipart/form-data to include ordered images (first image will be main)
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('price', String(price));
      fd.append('location', effectiveLocation);
      if (mapUrl) fd.append('mapUrl', mapUrl);
      fd.append('pricePeriod', pricePeriod);
      fd.append('availabilityCount', String(availabilityCount));
      if (description) fd.append('description', description);
      if (categoryId) fd.append('categoryId', categoryId);
      if (workingDays) fd.append('workingDays', workingDays);
      if (workingHours) fd.append('workingHours', workingHours);
      if (amenities && amenities.length > 0) fd.append('amenities', JSON.stringify(amenities));
      if (ownerEmail) fd.append('owner', ownerEmail);

      // append images in current slot order (only files)
      for (const slot of imageSlots) {
        if (slot?.file) fd.append('images', slot.file as File);
      }

      const token = typeof window !== 'undefined' ? localStorage.getItem('rh_token_client') : null;
      const headers: Record<string,string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/listings/create', { method: 'POST', credentials: 'include', headers, body: fd } as any);
      const data = await res.json().catch(()=>({}));
      if (!res.ok) {
        const msg = (data && data.error) ? String(data.error) : 'Failed to create listing';
        // If token is missing/expired, redirect user to login instead of throwing raw error
        if (res.status === 401 || /invalid|expired/i.test(msg)) {
          alert('Session expired or invalid. Please sign in again.');
          try { router.push('/login'); } catch {}
          return;
        }
        // Show server validation or other error to the user instead of throwing
        setError(msg);
        setLoading(false);
        return;
      }

      // If parent provided an onSaved handler (e.g., admin page), call it.
      if (onSaved) {
        try { onSaved(data.listing || data); } catch {}
      } else {
        // Redirect landlords to their listings page after creating
        router.push('/dashboard/landlord/listings');
      }
    } catch (err: any) {
      console.error('Create listing error:', err);
      setError(err.message || 'An unexpected error occurred');
    } finally { setLoading(false); }
  }

  return (
    <section className="max-w-3xl mx-auto bg-white p-6 rounded-xl shadow-md">
      <h1 className="text-2xl font-bold text-gray-800 mb-4">Create New Listing</h1>

      {error && <p className="text-red-500 mb-4">{error}</p>}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="font-medium">Title</label>
        <input type="text" value={title} onChange={(e)=>setTitle(e.target.value)} className="border rounded-md p-2" required />

        <label className="font-medium">Price</label>
        <input type="number" value={price} onChange={(e)=>setPrice(e.target.value)} className="border rounded-md p-2" required />

        <div className="flex items-center gap-4">
          <div>
            <label className="font-medium">Duration{" "}</label>
            <select value={pricePeriod} onChange={(e)=>setPricePeriod(e.target.value)} className="border rounded-md p-2">
              <option value="PER_MONTH">Per month</option>
              <option value="PER_NIGHT">Per night</option>
              <option value="WEEKLY">Weekly</option>
              <option value="ANNUALLY">Annually</option>
              <option value="DAILY">Daily</option>
            </select>
          </div>
        </div>

        <label className="font-medium">Type owner email (optional)</label>
        <input type="email" value={ownerEmail} onChange={(e)=>setOwnerEmail(e.target.value)} className="border rounded-md p-2" />

        <label className="font-medium">Google Maps URL (optional)</label>
        <input type="text" value={mapUrl} onChange={(e)=>setMapUrl(e.target.value)} className="border rounded-md p-2" />

        <label className="font-medium">About this property (description)</label>
        <textarea placeholder="Write a short description for the listing" value={description} onChange={(e)=>setDescription(e.target.value)} className="border rounded-md p-2" />

        <label className="font-medium">Amenities</label>
        <div className="text-sm text-gray-600 mb-2">Type an amenity and press Enter or comma</div>
        <div className="flex gap-2 mb-2 flex-wrap">
          {amenities.map((a,i)=>(<span key={i} className="px-2 py-1 bg-gray-100 text-sm rounded">{a}</span>))}
        </div>
        <input value={amenityInput} onChange={(e)=>setAmenityInput(e.target.value)} onKeyDown={handleAmenityKey} placeholder="Type an amenity" className="border rounded-md p-2" />

        <label className="font-medium">Category</label>
        <select value={categoryId ?? ''} onChange={(e)=>setCategoryId(e.target.value || null)} className="border rounded-md p-2">
          <option value="">(None)</option>
          {categories.map(c=>(<option key={c.id} value={c.id}>{c.name}</option>))}
        </select>

        <label className="font-medium">Location</label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <select value={selCountry} onChange={(e)=>{setSelCountry(e.target.value); setSelCity(''); setSelTown('');}} className="border rounded-md p-2">
            <option value="">Select Country</option>
            {[...new Set(locations.map((l:any)=>l.country))].map(c=>(<option key={c} value={c}>{c}</option>))}
          </select>
          <select value={selCity} onChange={(e)=>{setSelCity(e.target.value); setSelTown('');}} className="border rounded-md p-2">
            <option value="">Select City</option>
            {[...new Set(locations.filter((l:any)=>l.country===selCountry).map((l:any)=>l.city))].map(c=>(<option key={c} value={c}>{c}</option>))}
          </select>
          <select value={selTown} onChange={(e)=>setSelTown(e.target.value)} className="border rounded-md p-2">
            <option value="">Select Town</option>
            {[...new Set(locations.filter((l:any)=>l.country===selCountry && l.city===selCity).map((l:any)=>l.town))].map(t=>(<option key={t} value={t}>{t}</option>))}
          </select>
        </div>
        <div className="flex gap-2 mt-2">
          <button type="button" onClick={handleAddLocation} className="px-3 py-1 bg-gray-200 rounded">+ Add Location</button>
          <button type="button" onClick={handleClearLocation} className="px-3 py-1 bg-white border rounded">Clear</button>
        </div>

        <label className="font-medium">Working Days</label>
        <input placeholder="e.g. Mon-Fri" value={workingDays} onChange={(e)=>setWorkingDays(e.target.value)} className="border rounded-md p-2" />

        <label className="font-medium">Working Hours</label>
        <input placeholder="e.g. 9am-5pm" value={workingHours} onChange={(e)=>setWorkingHours(e.target.value)} className="border rounded-md p-2" />

        <label className="font-medium">Upload images (up to 10)</label>
        <p className="text-sm text-gray-500 mb-2">First image = main cover. Drag to reorder.</p>
        <div className="grid grid-cols-5 gap-2 mt-2">
          {/* Show uploaded images first */}
          {imageSlots.map((slot, i) => {
            if (!slot || !slot.preview) return null;
            return (
              <div 
                key={`img-${slot.preview}`} 
                className={`h-24 w-full rounded overflow-hidden border-2 relative bg-gray-50 flex items-center justify-center cursor-move ${i === 0 ? 'border-green-500 ring-2 ring-green-200' : 'border-gray-200'}`} 
                draggable 
                onDragStart={(e) => handleSlotDragStart(e, i)} 
                onDragOver={handleSlotDragOver} 
                onDrop={(e) => handleSlotDrop(e, i)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={slot.preview} alt={`preview-${i}`} className="h-full w-full object-cover" />
                {i === 0 && (
                  <span className="absolute top-1 left-1 bg-green-500 text-white text-xs px-1 rounded">Main</span>
                )}
                <span className="absolute bottom-1 left-1 bg-black/50 text-white text-xs px-1 rounded">{i + 1}</span>
                <button type="button" onClick={() => removeSlot(i)} className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600">×</button>
              </div>
            );
          })}
          {/* Upload button - always available */}
          <label className="h-24 w-full rounded overflow-hidden border-2 border-dashed border-gray-300 bg-gray-50 flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="text-xs text-gray-500">{imageSlots.length === 0 ? 'Add Image' : `Add (${imageSlots.length} uploaded)`}</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              addNewSlotWithFile(f);
              e.currentTarget.value = '';
            }} />
          </label>
        </div>

        <label className="font-medium">Availability (count)</label>
        <input type="number" min={0} value={availabilityCount} onChange={(e)=>setAvailabilityCount(parseInt(e.target.value||'0'))} className="border rounded-md p-2 w-24" />

        <div className="flex gap-2 justify-end mt-4">
          <button type="button" onClick={resetForm} className="px-4 py-2 bg-gray-100 rounded">Cancel</button>
          <button type="submit" disabled={loading} className="px-4 py-2 bg-blue-600 text-white rounded">{loading ? 'Saving...' : 'Save'}</button>
        </div>
      </form>
    </section>
  );
}
