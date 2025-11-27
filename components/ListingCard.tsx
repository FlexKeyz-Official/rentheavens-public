"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";

type Listing = {
  id: string;
  image?: string;
  images?: string[];
  title: string;
  price: number | string;
  location?: string;
  availability?: boolean;
  pricePeriod?: string;
};

function Collage({ images, title }: { images: string[]; title: string }) {
  const count = images.length;
  // 1 image handled elsewhere, this renders 2+ images
  if (count === 2) {
    return (
      <div className="grid grid-cols-2 gap-1 h-full w-full">
        {images.slice(0, 2).map((src, i) => (
          <div key={i} className="relative h-full">
            <Image src={src} alt={`${title} ${i + 1}`} fill className="object-cover" />
          </div>
        ))}
      </div>
    );
  }

  // For 3 or more images prefer the big-left + stacked-right layout
  if (count >= 3) {
    const rightImages = images.slice(1);
    const maxRightToShow = 3; // show up to 3 thumbnails on the right
    return (
      <div className="flex h-full w-full gap-1">
        <div className="relative flex-1 h-full rounded-sm overflow-hidden">
          <Image src={images[0]} alt={`${title} 1`} fill className="object-cover" />
        </div>
        <div className="flex flex-col gap-1 w-1/3">
          {rightImages.slice(0, maxRightToShow).map((src, i) => (
            <div key={i} className="relative h-1/3 min-h-[0] flex-1 overflow-hidden rounded-sm">
              <Image src={src} alt={`${title} ${i + 2}`} fill className="object-cover" />
              {i === maxRightToShow - 1 && rightImages.length > maxRightToShow && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white text-lg font-semibold">
                  +{rightImages.length - maxRightToShow}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // fallback (shouldn't reach here)
  return (
    <div className="grid grid-cols-2 gap-1 h-full w-full">
      {images.slice(0, 2).map((src, i) => (
        <div key={i} className="relative h-full">
          <Image src={src} alt={`${title} ${i + 1}`} fill className="object-cover" />
        </div>
      ))}
    </div>
  );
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

function formatPrice(value: number | string) {
  const n = typeof value === 'number' ? value : Number(value);
  if (isNaN(n)) return String(value);
  return n.toLocaleString();
}

function renderPriceBadge(price: number | string, pricePeriod?: string) {
  const formatted = formatPrice(price);
  const period = mapPricePeriod(pricePeriod);
  return (
    <>
      <span>GHS {formatted}</span>
      {period && <span className="ml-2 text-xs font-normal">/{period}</span>}
    </>
  );
}

const ListingCard = ({ listing }: { listing: Listing }) => {
  const imgs = listing.images && listing.images.length ? listing.images : listing.image ? [listing.image] : [];
  const [favorited, setFavorited] = useState(false);
  const [loadingFav, setLoadingFav] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function checkFav() {
      try {
        const res = await fetch(`/api/favorites`);
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        const found = (data.favorites || []).some((f: any) => f.unitId === listing.id || f.listingId === listing.id);
        setFavorited(!!found);
      } catch (e) {
        // ignore
      }
    }
    checkFav();
    return () => { mounted = false };
  }, [listing.id]);

  return (
    <Link href={`/listings/${listing.id}`} className="block h-full">
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 cursor-pointer w-full h-full flex flex-col relative">
        {/* Image section */}
        <div className="relative h-48 w-full bg-gray-100">
          {imgs.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center text-gray-400">No image</div>
          ) : imgs.length === 1 ? (
            <div className="relative h-full w-full">
              <Image src={imgs[0]} alt={listing.title} fill className="object-cover" />
            </div>
          ) : (
            <Collage images={imgs} title={listing.title} />
          )}

          {/* Favorite button */}
          <button
            onClick={async (e) => {
              e.preventDefault();
              e.stopPropagation();
              if (loadingFav) return;
              setLoadingFav(true);
              try {
                const res = await fetch('/api/favorites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ listingId: listing.id }) });
                if (res.ok) {
                  const data = await res.json();
                  setFavorited(!favorited && !!data.favorite);
                } else if (res.status === 401) {
                  // redirect to login
                  window.location.href = '/auth/login';
                }
              } catch (err) {
                console.error('Failed to toggle favorite', err);
              } finally {
                setLoadingFav(false);
              }
            }}
            aria-label={favorited ? 'Remove favorite' : 'Add to favorites'}
            className="absolute top-3 right-3 z-30 p-2 rounded-full bg-white/80 hover:bg-white"
          >
            <Heart className={`transition-colors ${favorited ? 'text-red-500' : 'text-gray-600'}`} size={18} />
          </button>

          {/* Price Badge */}
          <div className="absolute bottom-2 left-2 bg-black/70 text-white text-sm font-semibold py-1 px-3 rounded-full z-10">
            {renderPriceBadge(listing.price, listing.pricePeriod)}
          </div>

          

          {!listing.availability && (
            <div className="absolute top-2 right-2 bg-red-600 text-white text-xs font-semibold py-1 px-2 rounded z-20">
              Not available
            </div>
          )}
        </div>

        {/* Details */}
        <div className="p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-1 truncate">{listing.title}</h3>
          <p className="text-gray-500 text-sm truncate">{listing.location}</p>
        </div>
      </div>
    </Link>
  );
};

export default ListingCard;
