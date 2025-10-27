"use client";

import { Link, XCircle } from "lucide-react";

export default function ConnectedAccounts() {
  const accounts = [
    { id: 1, provider: "Google", status: "Connected" },
    { id: 2, provider: "Facebook", status: "Not Connected" },
  ];

  return (
    <div className="pt-24 pb-20 px-6 max-w-3xl mx-auto">
      <h1 className="text-3xl font-semibold mb-6">Connected Accounts</h1>

      <div className="space-y-4">
        {accounts.map((item) => (
          <div
            key={item.id}
            className="bg-white p-5 rounded-2xl shadow-sm flex justify-between items-center"
          >
            <div>
              <p className="font-medium">{item.provider}</p>
              <p className="text-sm text-gray-500">{item.status}</p>
            </div>

            {item.status === "Connected" ? (
              <button className="flex items-center gap-1 text-red-600 font-medium hover:text-red-800 transition">
                <XCircle size={18} />
                Disconnect
              </button>
            ) : (
              <button className="flex items-center gap-1 text-purple-600 font-medium hover:text-purple-800 transition">
                <Link size={18} />
                Connect
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
