"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Listing = {
  id: string;
  title: string;
  price: number;
  location: string;
  image?: string;
  images?: string[];
  mapUrl?: string | null;
  pricePeriod?: string;
  availability?: boolean;
  status: "PENDING" | "APPROVED" | "REJECTED";
  description?: string;
  amenities?: string[];
  category?: {
    id: string;
    name: string;
  } | null;
  owner?: string | { email?: string };
  workingDays?: string;
  workingHours?: string;
  createdAt: string;
};

export default function ListingPage() {
  const params = useParams<{ id: string }>();
  // useParams() in client components returns the params synchronously — read id directly
  const listingId = params.id;

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    async function fetchListing() {
      try {
        const res = await fetch(`/api/listings/${listingId}`);
        if (!res.ok) throw new Error("Failed to fetch listing");
        const data = await res.json();

        // Only show APPROVED listings
        if (data.listing?.status === "APPROVED") {
          setListing(data.listing);
          // Set initial selected image
          const images = [data.listing.image, ...(data.listing.images || [])].filter(Boolean);
          setSelectedImage(images[0] || null);
        } else {
          setListing(null);
        }
      } catch (err) {
        console.error("Failed to load listing:", err);
        setListing(null);
      } finally {
        setLoading(false);
      }
    }

    fetchListing();
  }, [listingId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <p className="text-lg text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-gray-100 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900">Listing not found or pending approval</h1>
            <div className="mt-6">
              <Link href="/" className="text-indigo-600 hover:text-indigo-500">
                Return home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const allImages = [
    listing.image,
    ...(listing.images?.filter((img) => img !== listing.image) || []),
  ].filter(Boolean) as string[];

  // Normalize owner email so TypeScript doesn't complain when owner can be a string or an object
  const ownerEmail = typeof listing.owner === "string" ? undefined : listing.owner?.email;

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        {/* Navigation */}
        <nav className="mb-8">
          <Link href="/" className="text-indigo-600 hover:text-indigo-500">
            ← Back to Home
          </Link>
        </nav>

        {/* Main Content */}
        <div className="bg-white rounded-lg shadow-xl overflow-hidden">
          {/* Image Gallery */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-6">
            {/* Main Image */}
            <div className="lg:col-span-2">
              <div className="aspect-w-16 aspect-h-9 rounded-lg overflow-hidden bg-gray-200">
                {selectedImage ? (
                  <img
                    src={selectedImage}
                    alt={listing.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                    <span className="text-gray-400">No image available</span>
                  </div>
                )}
              </div>
            </div>

            {/* Thumbnail Grid */}
            {allImages.length > 1 && (
              <div className="lg:col-span-2 grid grid-cols-4 sm:grid-cols-6 gap-2">
                {allImages.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(img)}
                    className={`aspect-w-1 aspect-h-1 rounded-md overflow-hidden ${
                      selectedImage === img
                        ? "ring-2 ring-indigo-500"
                        : "hover:opacity-75"
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${listing.title} - Image ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Listing Details */}
          <div className="p-6 space-y-6">
            <div className="border-b pb-6">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">
                    {listing.title}
                  </h1>
                    <p className="mt-2 text-gray-500">{listing.location}</p>
                    {!listing.availability && (
                      <p className="mt-2 text-sm text-red-600 font-semibold">Not available</p>
                    )}
                  {listing.category && (
                    <Link
                      href={`/categories/${listing.category.id}`}
                      className="inline-block mt-2 text-sm text-indigo-600 hover:text-indigo-500"
                    >
                      {listing.category.name}
                    </Link>
                  )}
                  {listing.owner && (
                    <p className="mt-2 text-gray-500">Owner: {typeof listing.owner === 'string' ? listing.owner : listing.owner?.email}</p>
                  )}
                  {listing.workingDays && (
                    <p className="mt-2 text-gray-500">Working Days: {listing.workingDays}</p>
                  )}
                  {listing.workingHours && (
                    <p className="mt-2 text-gray-500">Working Hours: {listing.workingHours}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-3xl font-bold text-indigo-600">
                    GH₵{listing.price.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Description */}
            {listing.description && (
              <div className="prose max-w-none">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  About this property
                </h2>
                <p className="text-gray-700">{listing.description}</p>
              </div>
            )}

            {/* Map: show embedded Google Map if mapUrl provided */}
            {listing.mapUrl && (
              <div className="border-t pt-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Location on map</h2>
                <div className="w-full rounded-lg overflow-hidden bg-gray-100">
                  <iframe
                    src={listing.mapUrl}
                    title={`Map for ${listing.title}`}
                    className="w-full h-80 border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    aria-label="Location map"
                  />
                </div>
              </div>
            )}

            {/* Amenities */}
            {listing.amenities && listing.amenities.length > 0 && (
              <div className="border-t pt-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Amenities
                </h2>
                <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {listing.amenities.map((amenity) => (
                    <li key={amenity} className="flex items-center gap-2">
                      <span>✓</span>
                      <span>{amenity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Contact Section */}
            <div className="border-t pt-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Contact Information
              </h2>
              <div className="bg-gray-50 rounded-lg p-6">
                {ownerEmail ? (
                  listing.availability ? (
                    <>
                      <p className="text-gray-700 mb-4">
                        Contact the owner to learn more about this property:
                      </p>
                      <a
                        href={`mailto:${ownerEmail}`}
                        className="inline-flex items-center px-4 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700"
                      >
                        Email Owner
                      </a>
                    </>
                  ) : (
                    <p className="text-gray-700 mb-4">This listing is currently not available for requests.</p>
                  )
                ) : (
                  <p className="text-gray-500">Contact information unavailable</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}