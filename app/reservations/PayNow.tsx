"use client";
import React, { useState } from "react";

export default function PayNow({ reservationId }: { reservationId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch('/api/paystack/initiate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reservationId }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to initiate payment');
      if (data?.authorization_url) {
        window.location.href = data.authorization_url;
        return;
      }
      setError('No payment URL returned');
    } catch (err: any) {
      setError(err.message || 'Failed to initiate payment');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4">
      <div className="mb-3 p-3 bg-yellow-50 border border-yellow-100 text-sm text-gray-700 rounded">
        <strong>Note:</strong> Paystack may apply a processing fee of approximately <strong>1.95%</strong> to the checkout total. The final charged amount may include this fee.
      </div>
      {error && <div className="text-sm text-red-500 mb-2">{error}</div>}
      <button onClick={start} disabled={busy} className="px-4 py-2 bg-purple-600 text-white rounded">
        {busy ? 'Redirecting...' : 'Complete payment to view receipt'}
      </button>
    </div>
  );
}
