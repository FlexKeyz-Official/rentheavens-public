"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";

interface Landlord {
  id: string;
  email: string;
}

interface Listing {
  id: string;
  title: string;
  price: number;
  location: string;
  status: string;
  userId: string;
  owner?: { email: string };
}

export default function AdminListingLandlordPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [landlords, setLandlords] = useState<Landlord[]>([]);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchListings();
    fetchLandlords();
  }, []);

  async function fetchListings() {
    try {
      const res = await fetch('/api/listings', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      setListings(data.listings || []);
    } catch (err) {
      console.error('Failed to fetch listings', err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchLandlords() {
    try {
      const res = await fetch('/api/landlords', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      setLandlords(data.landlords || []);
    } catch (err) {
      console.error('Failed to fetch landlords', err);
    }
  }

  async function assignLandlord(listing: Listing, landlord: Landlord) {
    setUpdating(true);
    try {
      const res = await fetch(`/api/admin/listings/${listing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ userId: landlord.id }),
      });
      if (res.ok) {
        setListings((prev) =>
          prev.map((l) =>
            l.id === listing.id ? { ...l, userId: landlord.id, owner: { email: landlord.email } } : l
          )
        );
        setSelectedListing(null);
        setSearchTerm("");
      } else {
        alert('Failed to assign landlord');
      }
    } catch (err) {
      console.error('Failed to assign', err);
      alert('Error assigning landlord');
    } finally {
      setUpdating(false);
    }
  }

  const filteredLandlords = landlords.filter((l) =>
    l.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 bg-white rounded-lg shadow">
      <h1 className="text-2xl font-bold mb-6">Assign Landlords to Listings</h1>

      {loading ? (
        <div>Loading listings...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Listings List */}
          <div className="lg:col-span-2">
            <h2 className="text-lg font-semibold mb-3">Listings</h2>
            <div className="space-y-2 max-h-96 overflow-y-auto border rounded p-3">
              {listings.map((listing) => (
                <button
                  key={listing.id}
                  onClick={() => {
                    setSelectedListing(listing);
                    setShowDropdown(true);
                    setSearchTerm("");
                  }}
                  className={`w-full text-left p-3 rounded border transition ${
                    selectedListing?.id === listing.id
                      ? 'bg-purple-100 border-purple-500'
                      : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  <div className="font-medium">{listing.title}</div>
                  <div className="text-sm text-gray-600">
                    Owner: {listing.owner?.email || 'Unassigned'}
                  </div>
                  <div className="text-xs text-gray-500">
                    {listing.location} • GHS {listing.price}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Landlord Dropdown */}
          <div>
            <h2 className="text-lg font-semibold mb-3">Change Owner</h2>
            {selectedListing ? (
              <div className="border rounded p-4 bg-gray-50">
                <div className="mb-3">
                  <p className="text-sm font-medium text-gray-700 mb-1">Selected Listing:</p>
                  <p className="text-sm font-semibold">{selectedListing.title}</p>
                  <p className="text-xs text-gray-500">
                    Current: {selectedListing.owner?.email || 'Unassigned'}
                  </p>
                </div>

                {/* Searchable Landlord Dropdown */}
                <div className="relative">
                  <label className="block text-sm font-medium mb-2">Search Landlord</label>
                  <div className="relative">
                    <div className="flex items-center border rounded p-2 bg-white">
                      <Search size={16} className="text-gray-400 mr-2" />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => {
                          setSearchTerm(e.target.value);
                          setShowDropdown(true);
                        }}
                        onFocus={() => setShowDropdown(true)}
                        placeholder="Search by email..."
                        className="flex-1 outline-none text-sm"
                      />
                      {searchTerm && (
                        <button
                          onClick={() => setSearchTerm("")}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>

                    {/* Dropdown Menu */}
                    {showDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded shadow-lg z-10 max-h-48 overflow-y-auto">
                        {filteredLandlords.length > 0 ? (
                          filteredLandlords.map((landlord) => (
                            <button
                              key={landlord.id}
                              onClick={() => assignLandlord(selectedListing, landlord)}
                              disabled={updating}
                              className="w-full text-left p-3 hover:bg-purple-50 border-b last:border-b-0 transition disabled:opacity-50"
                            >
                              <div className="font-medium text-sm">{landlord.email}</div>
                            </button>
                          ))
                        ) : (
                          <div className="p-3 text-center text-gray-500 text-sm">
                            No landlords found
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => {
                    setSelectedListing(null);
                    setShowDropdown(false);
                    setSearchTerm("");
                  }}
                  className="mt-4 w-full px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400 text-sm"
                >
                  Close
                </button>
              </div>
            ) : (
              <div className="p-4 bg-gray-50 rounded text-center text-gray-500">
                Select a listing to assign a landlord
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
