"use client";

import { Clock } from "lucide-react";

export default function ActivityLog() {
  const logs = [
    { id: 1, action: "Logged in from Chrome", time: "Today, 2:40 PM" },
    { id: 2, action: "Password Changed", time: "Yesterday, 11:10 AM" },
    { id: 3, action: "New Device Login - Samsung", time: "Oct 23, 9:28 AM" },
  ];

  return (
    <div className="pt-24 pb-20 px-6 max-w-3xl mx-auto">
      <h1 className="text-3xl font-semibold mb-6">Activity Log</h1>

      <div className="space-y-4">
        {logs.map((log) => (
          <div
            key={log.id}
            className="bg-white p-5 rounded-2xl shadow-sm flex items-start gap-4"
          >
            <Clock size={24} className="text-purple-600 mt-1" />
            <div>
              <p className="font-medium">{log.action}</p>
              <p className="text-sm text-gray-500">{log.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
