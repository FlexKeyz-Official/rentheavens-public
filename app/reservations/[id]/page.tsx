import Link from "next/link";
import PrintControls from "../PrintControls";

async function fetchReservation(id: string) {
  if (!id) throw new Error('Missing reservation id');
  const base = process.env.NEXT_PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
  const url = new URL(`/api/reservations/${id}`, base).toString();
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to load reservation');
  return res.json();
}

export default async function ReservationReceipt({ params }: { params: any }) {
  const resolvedParams = await params;
  const id = resolvedParams?.id;

  if (!id) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto bg-white p-6 rounded shadow">
          <h1 className="text-2xl font-bold mb-4">Reservation not found</h1>
          <p className="text-gray-600">No reservation id provided in the request.</p>
          <div className="mt-4">
            <Link href="/" className="text-indigo-600 hover:text-indigo-500">Return home</Link>
          </div>
        </div>
      </div>
    );
  }

  const { reservation } = await fetchReservation(id);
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

        <PrintControls listingId={r.listingId} />
      </div>
    </div>
  );
}
