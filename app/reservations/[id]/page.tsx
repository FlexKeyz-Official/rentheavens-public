import { use } from "react";
import Link from "next/link";

async function fetchReservation(id: string) {
  const res = await fetch(`/api/reservations/${id}`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to load reservation');
  return res.json();
}

export default async function ReservationReceipt({ params }: { params: { id: string } }) {
  const { reservation } = await fetchReservation(params.id);
  const r = reservation;

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto bg-white p-6 rounded shadow">
        <h1 className="text-2xl font-bold mb-4">Reservation Receipt</h1>
        <div className="space-y-2">
          <div><strong>Reservation ID:</strong> {r.id}</div>
          <div><strong>Name:</strong> {r.name}</div>
          <div><strong>Email:</strong> {r.email}</div>
          <div><strong>Phone:</strong> {r.phone || '-'}</div>
          <div><strong>Listing ID:</strong> {r.listingId}</div>
          <div><strong>Check-in:</strong> {new Date(r.checkIn).toLocaleString()}</div>
          {r.checkOut && <div><strong>Check-out:</strong> {new Date(r.checkOut).toLocaleString()}</div>}
          <div><strong>Guests:</strong> {r.guests ?? '-'}</div>
          <div><strong>Notes:</strong> {r.notes || '-'}</div>
          <div><strong>Created:</strong> {new Date(r.createdAt).toLocaleString()}</div>
        </div>

        <div className="mt-6 flex gap-2">
          <Link href={`/listings/${r.listingId}`} className="px-4 py-2 bg-gray-100 rounded">Back to listing</Link>
          <button onClick={() => window.print()} className="px-4 py-2 bg-indigo-600 text-white rounded">Print</button>
        </div>
      </div>
    </div>
  );
}
