"use client";
import React, { useState } from 'react';
import CreateListingForm from './CreateListingForm';

export default function ListingCreateToggle() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:gap-3 gap-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
          >
            Create Listing
          </button>

          {open && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3 py-2 border rounded text-sm"
            >
              Close
            </button>
          )}
        </div>

        <div className="text-sm text-gray-600 mt-2 sm:mt-0">
          {open ? 'Fill the form to add a new listing.' : 'View your listings below. Click create to add a new one.'}
        </div>
      </div>

      {open && (
        <div className="mt-4">
          <CreateListingForm />
        </div>
      )}
    </div>
  );
}
