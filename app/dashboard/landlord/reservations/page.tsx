import prisma from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/auth-server";
import Link from "next/link";
import type { Prisma } from "@prisma/client";

type ListingShort = Prisma.RentHeavenUnitGetPayload<{
  select: { id: true; title: true };
}>;

// FIX → Fully type the reservation including listing
type ReservationWithListing = Prisma.ReservationGetPayload<{
  include: { listing: { select: { id: true; title: true } } };
}>;

export default async function LandlordReservationsPage() {
  const user = await getCurrentUserFromCookie();
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto bg-white p-6 rounded shadow">
          <h1 className="text-xl font-semibold">Reservations</h1>
          <p className="mt-4 text-gray-600">
            Please sign in to view reservations for your listings.
          </p>
        </div>
      </div>
    );
  }

  // Get listings owned by this landlord
  const listings: ListingShort[] = await prisma.rentHeavenUnit.findMany({
    where: { userId: user.id },
    select: { id: true, title: true },
  });

  const listingIds = listings.map((l: ListingShort) => l.id);

  // FIX → Apply the ReservationWithListing[] type
  const reservations: ReservationWithListing[] =
    await prisma.reservation.findMany({
      where: { listingId: { in: listingIds } },
      include: { listing: { select: { id: true, title: true } } },
      orderBy: { createdAt: "desc" },
    });

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white p-6 rounded shadow">
        <h1 className="text-2xl font-bold mb-4">
          Reservations for your listings
        </h1>

        {reservations.length === 0 ? (
          <p className="text-gray-600">
            No reservations found for your listings.
          </p>
        ) : (
          <div className="space-y-4">
            {reservations.map((r) => (
              <div
                key={r.id}
                className="border rounded p-4 flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold">
                    {r.listing?.title ?? `Listing ${r.listingId}`}
                  </div>
                  <div className="text-sm text-gray-600">
                    Guest: {r.name} — {r.email}
                  </div>
                  <div className="text-sm text-gray-600">
                    Check-in:{" "}
                    {new Date(r.checkIn).toLocaleDateString()}
                  </div>
                  {r.checkOut && (
                    <div className="text-sm text-gray-600">
                      Check-out:{" "}
                      {new Date(r.checkOut).toLocaleDateString()}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/reservations/${r.id}`}
                    className="inline-flex items-center px-3 py-1.5 bg-indigo-600 text-white rounded text-sm"
                  >
                    View / Print
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
