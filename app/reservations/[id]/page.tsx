import Link from "next/link";
import PrintControls from "../PrintControls";
import PayNow from "../PayNow";
import prisma from '@/lib/prisma';

async function fetchReservation(id: string) {
  if (!id) throw new Error('Missing reservation id');

  // Server component — read directly from DB to avoid internal HTTP fetch
  try {
    const reservation = await prisma.reservation.findUnique({ where: { id }, include: { listing: { include: { owner: true } }, user: true } });
    if (!reservation) return { ok: false, status: 404, data: { error: 'Reservation not found' } };

    // Try to fetch payments separately; tolerate missing model/migration
    let payments: any[] = [];
    try {
      if ((prisma as any).payment && typeof (prisma as any).payment.findMany === 'function') {
        payments = await (prisma as any).payment.findMany({ where: { reservationId: id } });
      }
    } catch (e) {
      console.warn('Could not fetch payments for reservation page (maybe missing model/migration):', (e as any)?.message || e);
      payments = [];
    }

    const paid = !!reservation.paid || payments.some((p) => p.status === 'PAID');
    return { ok: true, status: 200, data: { reservation, paid, payments } };
  } catch (err) {
    console.error('fetchReservation DB error:', (err as any)?.message || err);
    return { ok: false, status: 500, data: { error: 'Failed to load reservation' } };
  }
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

  const fetchRes = await fetchReservation(id);
  if (!fetchRes.ok) {
    // show a helpful message (do not throw) — allow retry/initiate payment
    const error = fetchRes.data?.error || `Failed to load reservation (status ${fetchRes.status})`;
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto bg-white p-6 rounded shadow">
          <h1 className="text-2xl font-bold mb-4">Reservation</h1>
          <div className="text-red-600 mb-4">{error}</div>
          <div className="mt-4">
            <Link href="/" className="text-indigo-600 hover:text-indigo-500">Return home</Link>
          </div>
        </div>
      </div>
    );
  }

  const { reservation, paid } = fetchRes.data;
  const r = reservation;

  // If reservation isn't paid, render a prompt to complete payment
  if (!paid) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto bg-white p-6 rounded shadow">
          <h1 className="text-2xl font-bold mb-4">Reservation Pending Payment</h1>
          <p className="mb-4">This reservation is not yet paid. Complete payment to view the full receipt.</p>
          <div className="space-y-2">
            <div><strong>Name:</strong> {r.name}</div>
            <div><strong>Email:</strong> {r.email}</div>
            <div><strong>Created:</strong> {new Date(r.createdAt).toLocaleString()}</div>
          </div>
          {/* Owner contact so client can reach host even before payment if needed */}
          {r.listing?.owner && (
            <div className="mt-4">
              <h3 className="font-semibold">Host contact</h3>
              <div><strong>Name:</strong> {r.listing.owner.firstName || r.listing.owner.email}</div>
              <div><strong>Phone:</strong> {r.listing.owner.phone || '-'}</div>
              <div><strong>Email:</strong> {r.listing.owner.email || '-'}</div>
            </div>
          )}
          <PayNow reservationId={r.id} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto bg-white p-6 rounded shadow relative">
        {/* Multi-size watermark logos placed behind the receipt content */}
        <div className="absolute inset-0 pointer-events-none z-0">
          {/* Main large, slightly faded centered stamp */}
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-25 transform text-3xl font-extrabold text-gray-300 opacity-9 print:opacity-24 select-none tracking-wider uppercase">
            Rent Heavens
          </span>

          {/* Smaller, top-left casual stamp */}
          <span className="absolute left-10 top-16 -rotate-16 transform text-3xl font-bold text-gray-300 opacity-6 print:opacity-14 select-none tracking-wide">
            Rent Heavens
          </span>

          {/* Medium, bottom-right offset stamp */}
          <span className="absolute right-14 bottom-16 rotate-14 transform text-5xl font-extrabold text-gray-300 opacity-7 print:opacity-18 select-none tracking-wider">
            Rent Heavens
          </span>

        </div>

        <div className="relative z-10">
          <h1 className="text-2xl font-bold mb-4 pb-3">Reservation Receipt</h1>
          <div className="space-y-3">
            <div><strong>Reservation ID:</strong> <span className="text-pink-600">{r.id}</span></div>
            <div><strong>Name:</strong> {r.name}</div>
            <div><strong>Email:</strong> {r.email}</div>
            <div><strong>Phone:</strong> {r.phone || '-'}</div>
            <div><strong>Listing ID:</strong> {r.listingId}</div>
            <div><strong>Check-in:</strong> {new Date(r.checkIn).toLocaleString()}</div>
            {r.checkOut && <div><strong>Check-out:</strong> {new Date(r.checkOut).toLocaleString()}</div>}
            <div><strong>Guests:</strong> {r.guests ?? '-'}</div>
            <div><strong>Notes:</strong> {r.notes || '-'}</div>
            <div><strong>Created:</strong> {new Date(r.createdAt).toLocaleString()}</div>
            {r.listing?.owner && (
              <div className="pt-3 border-t mt-3">
                <h3 className="font-semibold">Host contact</h3>
                <div><strong>Name:</strong> {r.listing.owner.firstName || r.listing.owner.email}</div>
                <div><strong>Phone:</strong> {r.listing.owner.phone || '-'}</div>
                <div><strong>Email:</strong> {r.listing.owner.email || '-'}</div>
              </div>
            )}
          </div>

          <PrintControls listingId={r.listingId} />
        </div>
      </div>
    </div>
  );
}
