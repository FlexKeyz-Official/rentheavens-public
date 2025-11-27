import Link from "next/link";
import prisma from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/auth-server";
import type { Prisma } from "@prisma/client";

type ReservationWithListing = Prisma.ReservationGetPayload<{
  include: { listing: { select: { id: true; title: true } } };
}>;

export default async function MyReservationsPage() {
  const user = await getCurrentUserFromCookie();
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto bg-white p-6 rounded shadow">
          <h1 className="text-xl font-semibold">My Reservations</h1>
          <p className="mt-4 text-gray-600">Please sign in to view your reservations.</p>
        </div>
      </div>
    );
  }

  const reservations: ReservationWithListing[] = await prisma.reservation.findMany({
    where: {
      OR: [
        { email: user.email },
        { userId: user.id },
      ],
    },
    include: { listing: { select: { id: true, title: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white p-6 rounded shadow">
        <h1 className="text-2xl font-bold mb-4">My Reservations</h1>

        {reservations.length === 0 ? (
          <p className="text-gray-600">You have no reservations yet.</p>
        ) : (
          <div className="space-y-4">
            {reservations.map((r: ReservationWithListing) => (
              <div key={r.id} className="border rounded p-4 flex items-center justify-between">
                <div>
                  <div className="font-semibold">{r.listing?.title ?? `Listing ${r.listingId}`}</div>
                  <div className="text-sm text-gray-600">Check-in: {new Date(r.checkIn).toLocaleDateString()}</div>
                  {r.checkOut && <div className="text-sm text-gray-600">Check-out: {new Date(r.checkOut).toLocaleDateString()}</div>}
                  <div className="text-sm text-gray-600">Guests: {r.guests ?? '-'}</div>
                </div>

                <div className="flex items-center gap-2">
                  <Link href={`/reservations/${r.id}`} className="inline-flex items-center px-3 py-1.5 bg-indigo-600 text-white rounded text-sm">View / Print</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
