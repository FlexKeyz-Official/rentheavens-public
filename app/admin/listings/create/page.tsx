"use client";

import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";
import CreateListingForm from '@/components/CreateListingForm';
import Link from 'next/link';

export default function AdminCreateListingPage() {
  return (
    <DashboardLayoutAdmin>
      <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto bg-white p-6 rounded shadow">
          {/* Back link */}
          <div className="mb-4">
            <Link href="/admin/listings" className="text-blue-600 hover:underline flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Listings
            </Link>
          </div>

          <h1 className="text-2xl font-bold mb-6">Create New Listing (Admin)</h1>

          {/* Create listing form - same as landlord uses */}
          <div className="mb-6">
            <CreateListingForm 
              onSaved={() => {
                alert('Listing created successfully!');
                window.location.href = '/admin/listings';
              }} 
            />
          </div>

          <div className="mt-6 text-sm text-gray-600">
            <p>As an admin, your listing will be automatically approved and visible on the public site.</p>
          </div>
        </div>
      </div>
    </DashboardLayoutAdmin>
  );
}
