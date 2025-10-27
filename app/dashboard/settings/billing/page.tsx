"use client";

import { CreditCard, Plus, Trash2, CheckCircle } from "lucide-react";
import { useState } from "react";

export default function BillingSettingsPage() {
  const [methods, setMethods] = useState([
    {
      id: 1,
      type: "Visa",
      last4: "8421",
      expiry: "08/27",
      default: true
    },
    {
      id: 2,
      type: "MasterCard",
      last4: "1198",
      expiry: "03/26",
      default: false
    }
  ]);

  const makeDefault = (id: number) => {
    setMethods(methods.map(m => ({ ...m, default: m.id === id })));
  };

  const remove = (id: number) => {
    setMethods(methods.filter(m => m.id !== id));
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-24 px-4 pb-20">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
          <CreditCard className="text-purple-600" size={28} />
          Billing & Payment
        </h1>
        <p className="text-gray-500 mt-1">Manage your saved payment options</p>

        {/* Payment Methods List */}
        <div className="mt-8 space-y-5">
          {methods.map((method) => (
            <div
              key={method.id}
              className="flex justify-between items-center bg-white border border-gray-200 rounded-xl p-4 shadow-sm"
            >
              <div>
                <p className="font-semibold text-gray-800">
                  {method.type} **** {method.last4}
                </p>
                <p className="text-sm text-gray-500">Expires {method.expiry}</p>
                
                {method.default && (
                  <span className="flex items-center gap-1 mt-1 text-green-600 font-medium text-xs">
                    <CheckCircle size={14} /> Default Method
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                {!method.default && (
                  <button
                    onClick={() => makeDefault(method.id)}
                    className="px-3 py-1 rounded-lg text-xs bg-purple-600 hover:bg-purple-700 text-white transition"
                  >
                    Set Default
                  </button>
                )}

                <button
                  onClick={() => remove(method.id)}
                  className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-red-600 transition"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}

          {/* Add New Card */}
          <button className="w-full border border-dashed border-purple-600 hover:bg-purple-50 rounded-xl p-4 flex items-center justify-center gap-2 text-purple-700 font-medium transition">
            <Plus size={18} />
            Add Payment Method
          </button>
        </div>

      </div>
    </div>
  );
}
