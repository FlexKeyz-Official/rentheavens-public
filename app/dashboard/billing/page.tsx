"use client";

import { CreditCard, Download, Wallet, Bell, ShieldCheck } from "lucide-react";

export default function BillingPage() {
  return (
    <div className="pt-24 min-h-screen bg-gray-100">
      <div className="max-w-5xl mx-auto px-4 pb-20">

        {/* Header */}
        <header className="flex items-center justify-between mb-10">
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
            <CreditCard size={28} className="text-purple-600" />
            Billing & Payments
          </h1>

          <button className="bg-purple-600 hover:bg-purple-700 transition text-white px-4 py-2 rounded-xl text-sm font-medium">
            Update Billing
          </button>
        </header>

        {/* Current Plan */}
        <section className="bg-white rounded-2xl shadow-md p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-800">
            Current Plan
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            You are on the <strong className="text-purple-600">Premium Plan</strong>
          </p>

          <div className="flex items-center justify-between mt-4">
            <span className="text-2xl font-bold text-gray-900">$29/mo</span>
            <button className="flex items-center gap-2 text-purple-600 border border-purple-600 px-4 py-2 rounded-xl hover:bg-purple-50 transition text-sm">
              <ShieldCheck size={18} />
              Manage Subscription
            </button>
          </div>
        </section>

        {/* Recent Transactions */}
        <section>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Recent Payments</h2>

          <div className="space-y-3">
            {[1, 2, 3].map((rec) => (
              <div
                key={rec}
                className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex items-center justify-between"
              >
                <div>
                  <p className="font-medium text-gray-800">
                    Premium Plan Subscription
                  </p>
                  <p className="text-xs text-gray-500">20 Oct 2025</p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-semibold text-gray-900">$29</span>
                  <Download size={18} className="text-gray-500 hover:text-black cursor-pointer transition" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Smart Reminders */}
        <section className="bg-purple-50 border border-purple-200 rounded-2xl p-6 mt-10">
          <div className="flex items-center gap-3 mb-3">
            <Bell size={22} className="text-purple-600" />
            <h3 className="font-semibold text-gray-800">Auto-payment Notification</h3>
          </div>
          <p className="text-sm text-gray-600">
            You will be notified before any recurring charge occurs.
          </p>
        </section>
      </div>
    </div>
  );
}
