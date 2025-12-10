"use client";

import { useEffect, useState } from 'react';
import Toast from '@/components/Toast';

export default function PaymentsSettingsPage() {
  const [method, setMethod] = useState('paystack');
  const [paystackAccount, setPaystackAccount] = useState('');
  // paystack fields for recipient creation
  const [recipientName, setRecipientName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [bankCode, setBankCode] = useState('');

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type?: 'success' | 'error' } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/me');
        if (!res.ok) return;
        const data = await res.json();
        const user = data.user;
        if (user?.paymentMethod) setMethod(user.paymentMethod);
        if (user?.paystackAccount) setPaystackAccount(user.paystackAccount);
      } catch (e) {
        // ignore
      }
    })();
  }, []);

  // Save lightweight preference (no verification)
  async function savePreference() {
    setSaving(true);
    try {
      const payload: any = { paymentMethod: method };
      if (method === 'paystack') payload.paystackAccount = paystackAccount;
      const res = await fetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'include',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed');
      setToast({ msg: 'Saved', type: 'success' });
    } catch (err: any) {
      setToast({ msg: err?.message || 'Failed to save', type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  // Verify & create a Paystack transfer recipient, then persist recipient_code
  async function verifyAndCreateRecipient() {
    if (!recipientName || !accountNumber || !bankCode) {
      setToast({ msg: 'Please provide recipient name, account number and bank code', type: 'error' });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/paystack/recipients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'nuban', name: recipientName, accountNumber, bankCode }),
        credentials: 'include',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create recipient');

      // On success, recipient_code stored on user.paystackAccount by the API.
      setPaystackAccount(json.recipient?.recipient_code || '');
      setToast({ msg: 'Recipient created and saved', type: 'success' });
    } catch (err: any) {
      setToast({ msg: err?.message || 'Failed to create recipient', type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-3xl mx-auto bg-white p-6 rounded shadow">
        <h1 className="text-2xl font-bold mb-4">Payment Methods</h1>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Preferred Payment Method</label>
            <div className="mt-2 flex flex-col gap-2">
              <label className="inline-flex items-center gap-2">
                <input type="radio" name="pm" value="paystack" checked={method === 'paystack'} onChange={() => setMethod('paystack')} />
                <span>Paystack MoMo/Card(current)</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="radio" name="pm" value="manual" checked={method === 'manual'} onChange={() => setMethod('manual')} />
                <span>Manual / Bank Transfer</span>
              </label>
            </div>
          </div>

          {method === 'paystack' && (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700">Saved recipient / identifier</label>
                <input value={paystackAccount} onChange={(e) => setPaystackAccount(e.target.value)} className="mt-1 block w-full p-2 border rounded" placeholder="recipient code or email" />
                <div className="text-sm text-gray-500 mt-1">You can paste an existing recipient code or create/verify a new recipient below.</div>
              </div>

              <div className="pt-2 border-t">
                <h3 className="text-sm font-semibold mb-2">Create / verify recipient</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="Recipient name" className="p-2 border rounded" />
                  <input value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} placeholder="Account number" className="p-2 border rounded" />
                  <input value={bankCode} onChange={(e) => setBankCode(e.target.value)} placeholder="Bank code" className="p-2 border rounded sm:col-span-2" />
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <button className="px-4 py-2 bg-green-600 text-white rounded" onClick={verifyAndCreateRecipient} disabled={saving}>{saving ? 'Working...' : 'Verify & Save Recipient'}</button>
                  <button className="px-4 py-2 bg-indigo-600 text-white rounded" onClick={savePreference} disabled={saving}>{saving ? 'Saving...' : 'Save Preference'}</button>
                </div>
              </div>
            </div>
          )}

          {toast && <Toast message={toast.msg} type={toast.type === 'error' ? 'error' : 'success'} onClose={() => setToast(null)} />}
        </div>
      </div>
    </div>
  );
}
