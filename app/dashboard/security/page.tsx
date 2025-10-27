"use client";

import { Lock, Smartphone, ShieldCheck, LogOut } from "lucide-react";
import { useState } from "react";

export default function SecurityPage() {
  const [twoFA, setTwoFA] = useState(false);

  const sessions = [
    {
      id: 1,
      device: "Chrome • Windows",
      location: "Accra, Ghana",
      current: true,
    },
    {
      id: 2,
      device: "Safari • iPhone",
      location: "Kumasi, Ghana",
      current: false,
    },
  ];

  return (
    <div className="min-h-screen p-8 bg-background text-foreground">
      <h1 className="text-3xl font-bold mb-6 flex items-center gap-2">
        <ShieldCheck size={26} className="text-purple-600" />
        Security Center
      </h1>

      <div className="grid gap-8 max-w-4xl">
        {/* Change Password */}
        <div className="bg-white shadow-md rounded-2xl p-6 border border-gray-200">
          <h2 className="text-xl font-semibold flex items-center gap-2 mb-4">
            <Lock size={22} className="text-purple-500" />
            Change Password
          </h2>
          <form className="space-y-4">
            <input
              type="password"
              placeholder="Current Password"
              className="w-full p-3 rounded-lg border outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="password"
              placeholder="New Password"
              className="w-full p-3 rounded-lg border outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="password"
              placeholder="Confirm New Password"
              className="w-full p-3 rounded-lg border outline-none focus:ring-2 focus:ring-purple-500"
            />
            <button className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-3 rounded-lg transition">
              Update Password
            </button>
          </form>
        </div>

        {/* Two Factor Authentication */}
        <div className="bg-white shadow-md rounded-2xl p-6 border border-gray-200">
          <h2 className="text-xl font-semibold flex items-center gap-2 mb-3">
            <Smartphone size={22} className="text-purple-500" />
            Two-Factor Authentication
          </h2>
          <p className="text-gray-600 mb-4">
            Extra protection to keep your account safe.
          </p>
          <button
            onClick={() => setTwoFA(!twoFA)}
            className={`px-5 py-3 rounded-lg text-white transition ${
              twoFA
                ? "bg-green-600 hover:bg-green-700"
                : "bg-purple-600 hover:bg-purple-700"
            }`}
          >
            {twoFA ? "Disable 2FA" : "Enable 2FA"}
          </button>
        </div>

        {/* Active Sessions */}
        <div className="bg-white shadow-md rounded-2xl p-6 border border-gray-200">
          <h2 className="text-xl font-semibold flex items-center gap-2 mb-4">
            <ShieldCheck size={22} className="text-purple-500" />
            Active Sessions
          </h2>

          <div className="space-y-4">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="flex justify-between items-center p-4 rounded-xl bg-gray-50 border"
              >
                <div>
                  <p className="font-medium">{session.device}</p>
                  <p className="text-xs text-gray-500">
                    {session.location} {session.current && "• Current Session"}
                  </p>
                </div>
                {!session.current && (
                  <button className="text-red-500 hover:text-red-600">
                    <LogOut size={20} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
