"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";

export default function ReservePage() {
  const params = useParams() as { listingId: string };
  const listingId = params.listingId;
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState<number | "">(1);
  const [durationQty, setDurationQty] = useState<number | "">(1);
  const [durationUnit, setDurationUnit] = useState<string>("NIGHT");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showFeeNotice, setShowFeeNotice] = useState(false);

  useEffect(() => {
    // Ensure user is authenticated before allowing reservation
    async function checkAuth() {
      try {
        const res = await fetch('/api/me', { credentials: 'include' });
        if (!res.ok) {
          // redirect to login and preserve return-to
          router.push(`/auth/login?next=/reserve/${listingId}`);
        }
      } catch (e) {
        router.push(`/auth/login?next=/reserve/${listingId}`);
      }
    }

    checkAuth();
  }, [listingId, router]);

  async function performReservation() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId, name, email, phone, checkIn, checkOut, guests, notes, durationQty: durationQty || null, durationUnit })
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          router.push(`/auth/login?next=/reserve/${listingId}`);
          return;
        }
        setError(data?.error || 'Failed to create reservation');
        setBusy(false);
        return;
      }

      // If payment info returned, redirect user to payment gateway (Paystack)
      if (data?.payment?.authorization_url) {
        window.location.href = data.payment.authorization_url;
        return;
      }

      // otherwise navigate to receipt page
      router.push(`/reservations/${data.reservation.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create reservation');
      setBusy(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Show fee notice modal first
    setShowFeeNotice(true);
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-lg mx-auto bg-white p-6 rounded shadow">
        <h1 className="text-xl font-semibold mb-4">Reserve this listing</h1>
        {error && <div className="text-sm text-red-500 mb-2">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="w-full p-2 border rounded" />
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full p-2 border rounded" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (optional)" className="w-full p-2 border rounded" />

          <label className="block text-sm">Check-in</label>
          <input required type="datetime-local" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="w-full p-2 border rounded" />

          <label className="block text-sm">Check-out (optional)</label>
          <input type="datetime-local" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="w-full p-2 border rounded" />
          <label className="block text-sm">Number of guests</label>
          <input type="number" min={1} value={guests as any} onChange={(e) => setGuests(Number(e.target.value) || 1)} className="w-full p-2 border rounded" />

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-sm">Duration</label>
              <div className="flex gap-2">
                <input type="number" min={1} value={durationQty as any} onChange={(e) => setDurationQty(Number(e.target.value) || 1)} className="w-28 p-2 border rounded" />
                <select value={durationUnit} onChange={(e) => setDurationUnit(e.target.value)} className="p-2 border rounded">
                  <option value="NIGHT">Night(s)</option>
                  <option value="DAY">Day(s)</option>
                  <option value="WEEK">Week(s)</option>
                  <option value="MONTH">Month(s)</option>
                  <option value="YEAR">Year(s)</option>
                </select>
              </div>
            </div>
          </div>

          <textarea placeholder="Notes to the landlord (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full p-2 border rounded" />

          <div className="flex justify-end">
            <button type="submit" disabled={busy} className="px-4 py-2 bg-indigo-600 text-white rounded">{busy ? 'Saving...' : 'Get my receipt'}</button>
          </div>
        </form>
        <FeeModal open={showFeeNotice} onClose={() => setShowFeeNotice(false)} onConfirm={() => { setShowFeeNotice(false); performReservation(); }} />
      </div>
    </div>
  );
}
  
// Render FeeModal from component-level by exporting it, but we need to place an instance inside the default component.

// Fee confirmation modal rendered outside the form
function FeeModal({ open, onClose, onConfirm }: { open: boolean; onClose: () => void; onConfirm: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-lg p-6 max-w-lg w-full mx-4">
        <h3 className="text-lg font-bold mb-2">Important fee notice</h3>
        <p className="text-sm text-gray-700 mb-4">Paystack may apply a processing fee of approximately <strong>1.95%</strong> to the checkout total. The final charged amount may include this fee. Do you wish to proceed?</p>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-1 border rounded">Cancel</button>
          <button onClick={onConfirm} className="px-3 py-1 bg-indigo-600 text-white rounded">Proceed</button>
        </div>
      </div>
    </div>
  );
}

