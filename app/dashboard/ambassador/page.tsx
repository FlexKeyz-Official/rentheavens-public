"use client";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ambassador Program",
  description:
    "Join RentHeavens Ambassador Program. Share referrals, earn commissions, and withdraw earnings.",
  openGraph: {
    title: "RentHeavens Ambassador Program",
    description:
      "Invite friends and clients to RentHeavens and earn commissions for successful reservations.",
    url: "https://www.rentheavens.com/dashboard/ambassador",
    siteName: "RentHeavens",
    images: [
      { url: "/og-image.png", width: 1200, height: 630, alt: "RentHeavens Ambassador" },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "RentHeavens Ambassador Program",
    description:
      "Share your referral link and earn commissions from bookings.",
    images: ["/og-image.png"],
  },
};

import { useState, useEffect } from "react";
import { 
  Users, 
  Wallet, 
  Copy, 
  Check, 
  ExternalLink, 
  DollarSign,
  ArrowDownToLine,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp
} from "lucide-react";

interface Commission {
  id: string;
  amount: number;
  percentage: number;
  createdAt: string;
  reservation: {
    id: string;
    name: string;
    checkIn: string;
    listing: {
      id: string;
      title: string;
    };
  };
}

interface WithdrawalRequest {
  id: string;
  amount: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
  bankName: string;
  accountNumber: string;
  accountName: string;
  createdAt: string;
  processedAt?: string;
}

interface Referral {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  createdAt: string;
}

interface AmbassadorData {
  isAmbassador: boolean;
  referralCode?: string;
  referralLink?: string;
  ambassadorSince?: string;
  wallet?: {
    balance: number;
    totalEarned: number;
    totalWithdrawn: number;
  };
  referrals?: Referral[];
  referralCount?: number;
  commissions?: Commission[];
  withdrawalRequests?: WithdrawalRequest[];
}

export default function AmbassadorPage() {
  const [data, setData] = useState<AmbassadorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawForm, setWithdrawForm] = useState({
    amount: '',
    bankName: '',
    accountNumber: '',
    accountName: '',
    notes: ''
  });
  const [withdrawing, setWithdrawing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchAmbassadorData();
  }, []);

  const fetchAmbassadorData = async () => {
    try {
      const res = await fetch('/api/ambassador', { credentials: 'include' });
      const result = await res.json();
      setData(result);
    } catch (error) {
      console.error('Failed to fetch ambassador data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async () => {
    setApplying(true);
    try {
      const res = await fetch('/api/ambassador/apply', {
        method: 'POST',
        credentials: 'include'
      });
      const result = await res.json();
      if (res.ok) {
        setMessage({ type: 'success', text: 'You are now an ambassador!' });
        fetchAmbassadorData();
      } else {
        setMessage({ type: 'error', text: result.error || 'Failed to apply' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to apply' });
    } finally {
      setApplying(false);
    }
  };

  const copyToClipboard = async () => {
    if (data?.referralLink) {
      await navigator.clipboard.writeText(data.referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawing(true);
    setMessage(null);

    try {
      const res = await fetch('/api/ambassador/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          amount: parseFloat(withdrawForm.amount),
          bankName: withdrawForm.bankName,
          accountNumber: withdrawForm.accountNumber,
          accountName: withdrawForm.accountName,
          notes: withdrawForm.notes
        })
      });

      const result = await res.json();
      
      if (res.ok) {
        setMessage({ type: 'success', text: 'Withdrawal request submitted!' });
        setShowWithdrawModal(false);
        setWithdrawForm({ amount: '', bankName: '', accountNumber: '', accountName: '', notes: '' });
        fetchAmbassadorData();
      } else {
        setMessage({ type: 'error', text: result.error || 'Failed to submit request' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to submit request' });
    } finally {
      setWithdrawing(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Clock className="text-yellow-500" size={16} />;
      case 'APPROVED':
      case 'COMPLETED':
        return <CheckCircle className="text-green-500" size={16} />;
      case 'REJECTED':
        return <XCircle className="text-red-500" size={16} />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  // Not an ambassador yet - show apply section
  if (!data?.isAmbassador) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="bg-gradient-to-br from-purple-600 to-indigo-700 rounded-2xl p-8 text-white">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-4 bg-white/20 rounded-xl">
              <Users size={40} />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Become an Ambassador</h1>
              <p className="text-purple-200">Join our referral program and earn commissions</p>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-3 mb-8">
            <div className="bg-white/10 rounded-xl p-6">
              <div className="text-4xl font-bold mb-2">2%</div>
              <div className="text-purple-200">Commission on every reservation from your referrals</div>
            </div>
            <div className="bg-white/10 rounded-xl p-6">
              <div className="text-4xl font-bold mb-2">∞</div>
              <div className="text-purple-200">Unlimited referrals - no cap on earnings</div>
            </div>
            <div className="bg-white/10 rounded-xl p-6">
              <div className="text-4xl font-bold mb-2">24h</div>
              <div className="text-purple-200">Fast withdrawal processing</div>
            </div>
          </div>

          <div className="bg-white/10 rounded-xl p-6 mb-8">
            <h3 className="font-semibold text-lg mb-3">How it works:</h3>
            <ol className="space-y-3 text-purple-100">
              <li className="flex gap-3">
                <span className="bg-white/20 rounded-full w-6 h-6 flex items-center justify-center text-sm flex-shrink-0">1</span>
                <span>Apply to become an ambassador (instant approval)</span>
              </li>
              <li className="flex gap-3">
                <span className="bg-white/20 rounded-full w-6 h-6 flex items-center justify-center text-sm flex-shrink-0">2</span>
                <span>Get your unique referral link to share</span>
              </li>
              <li className="flex gap-3">
                <span className="bg-white/20 rounded-full w-6 h-6 flex items-center justify-center text-sm flex-shrink-0">3</span>
                <span>When someone signs up using your link and makes a reservation, you earn 2% commission</span>
              </li>
              <li className="flex gap-3">
                <span className="bg-white/20 rounded-full w-6 h-6 flex items-center justify-center text-sm flex-shrink-0">4</span>
                <span>Request a withdrawal anytime from your wallet</span>
              </li>
            </ol>
          </div>

          {message && (
            <div className={`mb-4 p-4 rounded-lg ${message.type === 'success' ? 'bg-green-500/20 text-green-100' : 'bg-red-500/20 text-red-100'}`}>
              {message.text}
            </div>
          )}

          <button
            onClick={handleApply}
            disabled={applying}
            className="w-full py-4 bg-white text-purple-600 font-bold rounded-xl hover:bg-purple-50 transition disabled:opacity-50"
          >
            {applying ? 'Applying...' : 'Become an Ambassador'}
          </button>
        </div>
      </div>
    );
  }

  // Ambassador dashboard
  return (
    <div className="space-y-6">
      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {message.text}
        </div>
      )}

      {/* Header Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-500 text-sm">Wallet Balance</span>
            <Wallet className="text-purple-600" size={20} />
          </div>
          <div className="text-2xl font-bold text-gray-900">
            GH₵{(data.wallet?.balance || 0).toLocaleString()}
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-500 text-sm">Total Earned</span>
            <TrendingUp className="text-green-600" size={20} />
          </div>
          <div className="text-2xl font-bold text-gray-900">
            GH₵{(data.wallet?.totalEarned || 0).toLocaleString()}
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-500 text-sm">Total Withdrawn</span>
            <ArrowDownToLine className="text-blue-600" size={20} />
          </div>
          <div className="text-2xl font-bold text-gray-900">
            GH₵{(data.wallet?.totalWithdrawn || 0).toLocaleString()}
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-500 text-sm">Referrals</span>
            <Users className="text-indigo-600" size={20} />
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {data.referralCount || 0}
          </div>
        </div>
      </div>

      {/* Referral Link */}
      <div className="bg-white rounded-xl p-6 shadow-sm">
        <h3 className="font-semibold text-gray-900 mb-4">Your Referral Link</h3>
        <div className="flex gap-3">
          <input
            type="text"
            value={data.referralLink || ''}
            readOnly
            className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-700"
          />
          <button
            onClick={copyToClipboard}
            className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
          >
            {copied ? <Check size={18} /> : <Copy size={18} />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
        <p className="text-sm text-gray-500 mt-3">
          Share this link with friends. When they sign up and make reservations, you earn 2% commission!
        </p>
      </div>

      {/* Withdraw Button */}
      {(data.wallet?.balance || 0) > 0 && (
        <button
          onClick={() => setShowWithdrawModal(true)}
          className="w-full py-4 bg-green-600 text-white font-semibold rounded-xl hover:bg-green-700 flex items-center justify-center gap-2"
        >
          <DollarSign size={20} />
          Request Withdrawal
        </button>
      )}

      {/* Commissions */}
      <div className="bg-white rounded-xl p-6 shadow-sm">
        <h3 className="font-semibold text-gray-900 mb-4">Commission History</h3>
        {data.commissions && data.commissions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-gray-500 text-sm border-b">
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Listing</th>
                  <th className="pb-3">Guest</th>
                  <th className="pb-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.commissions.map((commission) => (
                  <tr key={commission.id} className="border-b last:border-0">
                    <td className="py-3 text-sm text-gray-600">
                      {new Date(commission.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 text-sm text-gray-900">
                      {commission.reservation.listing.title}
                    </td>
                    <td className="py-3 text-sm text-gray-600">
                      {commission.reservation.name}
                    </td>
                    <td className="py-3 text-sm text-green-600 font-semibold text-right">
                      +GH₵{commission.amount.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">
            No commissions yet. Share your referral link to start earning!
          </p>
        )}
      </div>

      {/* Referrals List */}
      <div className="bg-white rounded-xl p-6 shadow-sm">
        <h3 className="font-semibold text-gray-900 mb-4">Your Referrals</h3>
        {data.referrals && data.referrals.length > 0 ? (
          <div className="space-y-3">
            {data.referrals.map((referral) => (
              <div key={referral.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-gray-900">
                    {referral.firstName} {referral.lastName}
                  </div>
                  <div className="text-sm text-gray-500">{referral.email}</div>
                </div>
                <div className="text-sm text-gray-500">
                  Joined {new Date(referral.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">
            No referrals yet. Share your link to invite friends!
          </p>
        )}
      </div>

      {/* Withdrawal Requests */}
      <div className="bg-white rounded-xl p-6 shadow-sm">
        <h3 className="font-semibold text-gray-900 mb-4">Withdrawal Requests</h3>
        {data.withdrawalRequests && data.withdrawalRequests.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-gray-500 text-sm border-b">
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3">Bank</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.withdrawalRequests.map((request) => (
                  <tr key={request.id} className="border-b last:border-0">
                    <td className="py-3 text-sm text-gray-600">
                      {new Date(request.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 text-sm font-semibold text-gray-900">
                      GH₵{request.amount.toLocaleString()}
                    </td>
                    <td className="py-3 text-sm text-gray-600">
                      {request.bankName} - {request.accountNumber}
                    </td>
                    <td className="py-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium
                        ${request.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' : ''}
                        ${request.status === 'APPROVED' ? 'bg-blue-100 text-blue-800' : ''}
                        ${request.status === 'COMPLETED' ? 'bg-green-100 text-green-800' : ''}
                        ${request.status === 'REJECTED' ? 'bg-red-100 text-red-800' : ''}
                      `}>
                        {getStatusIcon(request.status)}
                        {request.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">
            No withdrawal requests yet.
          </p>
        )}
      </div>

      {/* Withdrawal Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Request Withdrawal</h3>
            <form onSubmit={handleWithdraw} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount (GH₵)</label>
                <input
                  type="number"
                  value={withdrawForm.amount}
                  onChange={(e) => setWithdrawForm({ ...withdrawForm, amount: e.target.value })}
                  max={data.wallet?.balance || 0}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder={`Max: GH₵${(data.wallet?.balance || 0).toLocaleString()}`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bank Name</label>
                <input
                  type="text"
                  value={withdrawForm.bankName}
                  onChange={(e) => setWithdrawForm({ ...withdrawForm, bankName: e.target.value })}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="e.g. GTBank"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Account Number</label>
                <input
                  type="text"
                  value={withdrawForm.accountNumber}
                  onChange={(e) => setWithdrawForm({ ...withdrawForm, accountNumber: e.target.value })}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="0123456789"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Account Name</label>
                <input
                  type="text"
                  value={withdrawForm.accountName}
                  onChange={(e) => setWithdrawForm({ ...withdrawForm, accountName: e.target.value })}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="John Doe"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
                <textarea
                  value={withdrawForm.notes}
                  onChange={(e) => setWithdrawForm({ ...withdrawForm, notes: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  rows={2}
                  placeholder="Any additional notes..."
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWithdrawModal(false)}
                  className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={withdrawing}
                  className="flex-1 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  {withdrawing ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
