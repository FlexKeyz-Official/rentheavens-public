"use client";

import { useEffect, useState } from "react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const data = [
  { name: "Mon", views: 120 },
  { name: "Tue", views: 200 },
  { name: "Wed", views: 150 },
  { name: "Thu", views: 300 },
  { name: "Fri", views: 260 },
  { name: "Sat", views: 180 },
  { name: "Sun", views: 210 },
];

export default function OverviewPage() {
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch("/api/me", {
          credentials: "include", // ✅ ensure cookie passes
        });

        const data = await res.json();

        if (res.ok && data?.user?.email) {
          setUserEmail(data.user.email);
        } else {
          setUserEmail(null);
        }
      } catch (err) {
        console.error("LOAD USER ERROR:", err);
        setUserEmail(null);
      }
    }

    loadUser();
  }, []);

  return (
    <section className="w-full space-y-8">
      <h1 className="text-2xl font-bold text-gray-800">
        Welcome back
        {userEmail ? `, ${userEmail.split("@")[0]}` : ""} 👋
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard label="Favorites" value={8} />
        <StatCard label="Applications" value={3} />
        <StatCard label="Unread Messages" value={2} />
      </div>

      <div className="bg-white p-6 rounded-xl shadow-lg">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">
          Weekly Activity
        </h2>
        <div style={{ width: '100%', height: '300px', minWidth: '0', minHeight: '300px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="viewGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="10%" stopColor="#9333ea" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#9333ea" stopOpacity={0.1} />
                </linearGradient>
              </defs>

              <XAxis dataKey="name" stroke="#888" />
              <YAxis stroke="#888" />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="views"
                stroke="#9333ea"
                fillOpacity={1}
                fill="url(#viewGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white p-6 rounded-xl shadow-md flex flex-col items-start gap-1">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-3xl font-bold text-purple-600">{value}</p>
    </div>
  );
}
