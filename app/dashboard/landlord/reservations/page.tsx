import prisma from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/auth-server";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import ReservationSearch from '@/components/ReservationSearch';

type ListingShort = Prisma.RentHeavenUnitGetPayload<{
  select: { id: true; title: true };
}>;

// FIX → Fully type the reservation including listing
type ReservationWithListing = Prisma.ReservationGetPayload<{
  include: { listing: { select: { id: true; title: true } } };
}>;

export default async function LandlordReservationsPage({ searchParams }: { searchParams?: { q?: string; page?: string } }) {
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

  const q = (searchParams?.q || "").toString().trim();
  const pageNum = Math.max(1, parseInt((searchParams?.page || '1').toString() || '1'));
  const take = 10;
  const skip = (pageNum - 1) * take;

  // Ensure we only fetch reservations for listings owned by this landlord.
  // Use a relational filter on the listing to guarantee correctness even
  // if listingIds is empty or malformed.
  const baseWhere: any = { listing: { userId: user.id } };

  const searchWhere = q ? {
    AND: [
      baseWhere,
      {
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { email: { contains: q, mode: 'insensitive' } },
          { id: { contains: q, mode: 'insensitive' } },
          { listing: { title: { contains: q, mode: 'insensitive' } } },
        ],
      },
    ],
  } : baseWhere;

  const total = await prisma.reservation.count({ where: searchWhere });
  // Debug info — show on-page so it's easy to inspect while developing
  const sample: any[] = await prisma.reservation.findMany({ where: searchWhere, take: 5, orderBy: { createdAt: 'desc' } });
  try {
    console.log('[LandlordReservations] q=', q, 'page=', pageNum, 'take=', take, 'skip=', skip);
    console.log('[LandlordReservations] searchWhere=', JSON.stringify(searchWhere));
    console.log('[LandlordReservations] total=', total);
    console.log('[LandlordReservations] sample ids=', sample.map((s: any) => s.id));
  } catch (e) {
    console.warn('[LandlordReservations] debug log failed', (e as any)?.message || e);
  }
  const reservations: ReservationWithListing[] =
    await prisma.reservation.findMany({
      where: searchWhere,
      include: { listing: { select: { id: true, title: true } } },
      orderBy: { createdAt: "desc" },
      take,
      skip,
    });

  const pageCount = Math.max(1, Math.ceil(total / take));

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white p-6 rounded shadow">
        <h1 className="text-2xl font-bold mb-4">
          Reservations for your listings
        </h1>

        <ReservationSearch defaultQ={q} placeholder="Search by name, email, listing id or title" />

        {/* Debug panel: visible while troubleshooting search */}
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-100 text-sm text-gray-700">
          <div><strong>Debug:</strong> q="{q}" — total matches: {total}</div>
          <div className="mt-1">Sample ids: {sample.length === 0 ? 'none' : sample.map(s => s.id).join(', ')}</div>
        </div>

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

            {/* Pagination */}
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">Showing {total === 0 ? 0 : (skip + 1)} - {Math.min(skip + reservations.length, total)} of {total}</div>
              <div className="flex items-center gap-2">
                {pageNum > 1 ? (
                  <Link href={`?q=${encodeURIComponent(q)}&page=${pageNum - 1}`} className="px-3 py-1 border rounded">Prev</Link>
                ) : (
                  <button disabled className="px-3 py-1 border rounded opacity-50">Prev</button>
                )}

                <div className="text-sm">Page {pageNum} / {pageCount}</div>

                {pageNum < pageCount ? (
                  <Link href={`?q=${encodeURIComponent(q)}&page=${pageNum + 1}`} className="px-3 py-1 border rounded">Next</Link>
                ) : (
                  <button disabled className="px-3 py-1 border rounded opacity-50">Next</button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
