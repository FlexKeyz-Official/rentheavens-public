"use client";

import { useState, useEffect } from "react";
import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";
import {
  Clock,
  CheckCircle,
  XCircle,
  User,
  Wallet,
  ArrowDownToLine,
  AlertCircle,
} from "lucide-react";

interface WithdrawalRequest {
  id: string;
  amount: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";
  bankName: string;
  accountNumber: string;
  accountName: string;
  notes?: string;
  createdAt: string;
  processedAt?: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export default function AdminWithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [processing, setProcessing] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    fetchWithdrawals();
  }, [filter]);

  const fetchWithdrawals = async () => {
    try {
      const url = filter === "all" 
        ? "/api/admin/withdrawals" 
        : `/api/admin/withdrawals?status=${filter}`;
      const res = await fetch(url, { credentials: "include" });
      const data = await res.json();
      if (res.ok) {
        setWithdrawals(data.withdrawals || []);
      }
    } catch (error) {
      console.error("Failed to fetch withdrawals:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id: string, action: "approve" | "reject" | "complete") => {
    setProcessing(id);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/withdrawals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id, action }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ type: "success", text: data.message || "Action completed" });
        fetchWithdrawals();
      } else {
        setMessage({ type: "error", text: data.error || "Action failed" });
      }
    } catch (error) {
      setMessage({ type: "error", text: "Action failed" });
    } finally {
      setProcessing(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <Clock size={14} /> Pending
          </span>
        );
      case "APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            <CheckCircle size={14} /> Approved
          </span>
        );
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircle size={14} /> Completed
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XCircle size={14} /> Rejected
          </span>
        );
      default:
        return null;
    }
  };

  const pendingCount = withdrawals.filter((w) => w.status === "PENDING").length;

  return (
    <DashboardLayoutAdmin>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Withdrawal Requests</h1>
            <p className="text-gray-500 text-sm mt-1">
              Manage ambassador withdrawal requests
            </p>
          </div>

          {pendingCount > 0 && (
            <div className="flex items-center gap-2 px-4 py-2 bg-yellow-50 border border-yellow-200 rounded-lg">
              <AlertCircle className="text-yellow-600" size={20} />
              <span className="text-yellow-800 font-medium">
                {pendingCount} pending request{pendingCount > 1 ? "s" : ""}
              </span>
            </div>
          )}
        </div>

        {/* Message */}
        {message && (
          <div
            className={`p-4 rounded-lg ${
              message.type === "success"
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Filters */}
        <div className="flex gap-2 flex-wrap">
          {["all", "PENDING", "APPROVED", "COMPLETED", "REJECTED"].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                filter === status
                  ? "bg-purple-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {status === "all" ? "All" : status.charAt(0) + status.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {/* Withdrawals List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600"></div>
          </div>
        ) : withdrawals.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl shadow-sm">
            <Wallet className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-500">No withdrawal requests found</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase">
                      Ambassador
                    </th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase">
                      Amount
                    </th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase">
                      Bank Details
                    </th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase">
                      Date
                    </th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase">
                      Status
                    </th>
                    <th className="text-right py-4 px-6 text-xs font-semibold text-gray-600 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {withdrawals.map((withdrawal) => (
                    <tr key={withdrawal.id} className="hover:bg-gray-50">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                            <User className="text-purple-600" size={20} />
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">
                              {withdrawal.user.firstName} {withdrawal.user.lastName}
                            </div>
                            <div className="text-sm text-gray-500">
                              {withdrawal.user.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="font-semibold text-gray-900">
                          GH₵{withdrawal.amount.toLocaleString()}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-sm">
                          <div className="font-medium text-gray-900">
                            {withdrawal.bankName}
                          </div>
                          <div className="text-gray-500">
                            {withdrawal.accountNumber}
                          </div>
                          <div className="text-gray-500">
                            {withdrawal.accountName}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-600">
                        {new Date(withdrawal.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-6">
                        {getStatusBadge(withdrawal.status)}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {withdrawal.status === "PENDING" && (
                            <>
                              <button
                                onClick={() => handleAction(withdrawal.id, "approve")}
                                disabled={processing === withdrawal.id}
                                className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleAction(withdrawal.id, "reject")}
                                disabled={processing === withdrawal.id}
                                className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {withdrawal.status === "APPROVED" && (
                            <button
                              onClick={() => handleAction(withdrawal.id, "complete")}
                              disabled={processing === withdrawal.id}
                              className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 disabled:opacity-50"
                            >
                              Mark Paid
                            </button>
                          )}
                          {(withdrawal.status === "COMPLETED" ||
                            withdrawal.status === "REJECTED") && (
                            <span className="text-sm text-gray-400">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-500 text-sm">Pending</span>
              <Clock className="text-yellow-500" size={20} />
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {withdrawals.filter((w) => w.status === "PENDING").length}
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-500 text-sm">Approved</span>
              <CheckCircle className="text-blue-500" size={20} />
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {withdrawals.filter((w) => w.status === "APPROVED").length}
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-500 text-sm">Completed</span>
              <ArrowDownToLine className="text-green-500" size={20} />
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {withdrawals.filter((w) => w.status === "COMPLETED").length}
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-500 text-sm">Total Paid Out</span>
              <Wallet className="text-purple-500" size={20} />
            </div>
            <div className="text-2xl font-bold text-gray-900">
              GH₵
              {withdrawals
                .filter((w) => w.status === "COMPLETED")
                .reduce((sum, w) => sum + w.amount, 0)
                .toLocaleString()}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayoutAdmin>
  );
}
