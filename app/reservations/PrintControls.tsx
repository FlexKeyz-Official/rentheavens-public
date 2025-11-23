"use client";

import Link from "next/link";

export default function PrintControls({ listingId }: { listingId: string }) {
  return (
    <div className="mt-6 flex gap-2 print:hidden">
      <Link
        href={`/listings/${listingId}`}
        className="px-4 py-2 rounded-xl bg-white/60 backdrop-blur shadow-sm border hover:bg-white/80 transition"
      >
        Back to Listing
      </Link>

      <button
        onClick={() => window.print()}
        className="px-4 py-2 rounded-xl bg-indigo-600 text-white shadow hover:bg-indigo-700 transition"
      >
        Print
      </button>
    </div>
  );
}