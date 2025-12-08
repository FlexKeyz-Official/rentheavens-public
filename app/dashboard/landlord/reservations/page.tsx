import prisma from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/auth-server";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import ReservationSearch from '@/components/ReservationSearch';

type ListingShort = Prisma.RentHeavenUnitGetPayload<{
  select: { id: true; title: true };
}>;

// Fully type the reservation including listing
type ReservationWithListing = Prisma.ReservationGetPayload<{
  include: { listing: { select: { id: true; title: true } } };
}>;

export default async function LandlordReservationsPage(props: { searchParams?: { q?: string; page?: string } } = {}) {
  const searchParams = props.searchParams ?? {};

  // Top-level safety: catch any unexpected runtime errors and render a safe message.
  try {
    const user = await getCurrentUserFromCookie();
    if (!user) {
      return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto bg-white p-6 rounded shadow">
            <h1 className="text-xl font-semibold">Reservations</h1>
            <p className="mt-4 text-gray-600">Please sign in to view reservations for your listings.</p>
          </div>
        </div>
      );
    }

    // Get listings owned by this landlord
    const listings: ListingShort[] = await prisma.rentHeavenUnit.findMany({
      where: { userId: user.id },
      select: { id: true, title: true },
    });

    // Prepare defaults
    const take = 10;
    let q = '';
    let pageNum = 1;
    let skip = 0;
    let total = 0;
    let sample: any[] = [];
    let reservations: ReservationWithListing[] = [];
    let pageCount = 1;

    q = '';
    pageNum = 1;
    skip = 0;

    // Build base filter to ensure landlord only sees reservations for their listings
    const baseWhere: any = { listing: { userId: user.id } };

    // Build search filter — safe to compute even if `q` is empty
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

    // Query DB inside try/catch — any DB error will be logged and the page will render an empty state
    try {
      total = await prisma.reservation.count({ where: searchWhere });
      sample = await prisma.reservation.findMany({ where: searchWhere, take: 5, orderBy: { createdAt: 'desc' } });
      reservations = await prisma.reservation.findMany({
        where: searchWhere,
        include: { listing: { select: { id: true, title: true } } },
        orderBy: { createdAt: "desc" },
        take,
        skip,
      });
      pageCount = Math.max(1, Math.ceil(total / take));
    } catch (e) {
      console.warn('[LandlordReservations] DB query failed', (e as any)?.message || e);
      total = 0;
      sample = [];
      reservations = [];
      pageCount = 1;
    }

    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto bg-white p-6 rounded shadow">
          <h1 className="text-2xl font-bold mb-4">Reservations for your listings</h1>

          <ReservationSearch defaultQ={q} placeholder="Search by name, email, listing id or title" />

          {/* Debug panel: visible while troubleshooting search */}
          <div className="mb-4 p-3 bg-yellow-50 border border-yellow-100 text-sm text-gray-700">
            <div><strong>Debug:</strong> q="{q}" — total matches: {total}</div>
            <div className="mt-1">Sample ids: {sample.length === 0 ? 'none' : sample.map(s => s.id).join(', ')}</div>
          </div>

          {reservations.length === 0 ? (
            <p className="text-gray-600">No reservations found for your listings.</p>
          ) : (
            <div className="space-y-4">
              {reservations.map((r) => (
                <div key={r.id} className="border rounded p-4 flex items-center justify-between">
                  <div>
                    <div className="font-semibold">{r.listing?.title ?? `Listing ${r.listingId}`}</div>
                    <div className="text-sm text-gray-600">Guest: {r.name} — {r.email}</div>
                    <div className="text-sm text-gray-600">Check-in: {new Date(r.checkIn).toLocaleDateString()}</div>
                    {r.checkOut && (
                      <div className="text-sm text-gray-600">Check-out: {new Date(r.checkOut).toLocaleDateString()}</div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Link href={`/reservations/${r.id}`} className="inline-flex items-center px-3 py-1.5 bg-indigo-600 text-white rounded text-sm">View / Print</Link>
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
  } catch (err) {
    console.error('[LandlordReservations] unexpected failure', (err as any)?.message || err);
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto bg-white p-6 rounded shadow">
          <h1 className="text-xl font-semibold">Reservations</h1>
          <p className="mt-4 text-gray-600">An unexpected error occurred while loading reservations. Please try again later.</p>
        </div>
      </div>
    );
  }
}
 
