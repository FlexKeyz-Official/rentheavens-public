import prisma from '@/lib/prisma';
import { getCurrentUserFromCookie } from '@/lib/auth-server';
import Link from 'next/link';
import CreateListingForm from '@/components/CreateListingForm';

export default async function LandlordListingsPage() {
  const user = await getCurrentUserFromCookie();
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto bg-white p-6 rounded shadow">
          <h1 className="text-xl font-semibold">Listings</h1>
          <p className="mt-4 text-gray-600">Please sign in to manage your listings.</p>
        </div>
      </div>
    );
  }

  if (user.role !== 'LANDLORD' && user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto bg-white p-6 rounded shadow">
          <h1 className="text-xl font-semibold">Listings</h1>
          <p className="mt-4 text-gray-600">Only landlords may create listings. If you need to host, please contact support.</p>
        </div>
      </div>
    );
  }

  // Fetch listings created by this landlord
  let listings: any[] = [];
  try {
    listings = await prisma.rentHeavenUnit.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, status: true, createdAt: true },
    });
  } catch (e) {
    console.warn('Failed to load landlord listings', (e as any)?.message || e);
    listings = [];
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white p-6 rounded shadow">
        <h1 className="text-2xl font-bold mb-4">Your Listings</h1>

        {/* Shared Create listing form */}
        <div className="mb-6">
          {/* Client component */}
          {/* @ts-ignore */}
          <CreateListingForm />
        </div>

        <h2 className="text-lg font-semibold mb-2">Existing listings</h2>
        {listings.length === 0 ? (
          <p className="text-gray-600">You haven't created any listings yet.</p>
        ) : (
          <div className="space-y-3">
            {listings.map((l) => (
              <div key={l.id} className="border rounded p-3 flex items-center justify-between">
                <div>
                  <div className="font-semibold">{l.title}</div>
                  <div className="text-sm text-gray-600">Created: {new Date(l.createdAt).toLocaleDateString()}</div>
                </div>
                <div className="text-sm">
                  <span className={`px-2 py-1 rounded text-xs ${l.status === 'APPROVED' ? 'bg-green-100 text-green-800' : l.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                    {l.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 text-sm text-gray-600">
          Pending listings must be approved by an admin in <Link href="/admin/approvals" className="underline">Admin → Approvals</Link> before they are visible on the public site.
        </div>
      </div>
    </div>
  );
}
