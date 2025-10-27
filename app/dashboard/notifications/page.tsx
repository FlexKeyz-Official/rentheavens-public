"use client";

import { Bell, Search, CheckCheck, MailX, Filter } from "lucide-react";
import { useState } from "react";

export default function NotificationsPage() {
  const [notifications] = useState([
    {
      id: 1,
      title: "New Message from Landlord",
      text: "Your inquiry about the Accra apartment has been replied.",
      unread: true,
      time: "10 min ago",
    },
    {
      id: 2,
      title: "Application Update",
      text: "Your Koforidua rental is under review.",
      unread: false,
      time: "2 hrs ago",
    },
    {
      id: 3,
      title: "Price Drop Alert",
      text: "Price reduced for a saved listing.",
      unread: true,
      time: "1 day ago",
    },
  ]);

  return (
    <div className="pt-24 min-h-screen bg-gray-100 text-gray-800">
      <div className="max-w-4xl mx-auto px-4 pb-16">
        {/* Page Header */}
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-semibold flex items-center gap-2">
            <Bell size={26} /> Notifications
          </h1>

          <div className="flex gap-2">
            <button className="bg-white p-2 rounded-lg shadow hover:bg-gray-50 transition">
              <Search size={18} />
            </button>
            <button className="bg-white p-2 rounded-lg shadow hover:bg-gray-50 transition">
              <Filter size={18} />
            </button>
            <button className="bg-purple-600 text-white p-2 rounded-lg shadow hover:bg-purple-700 transition flex items-center gap-1">
              <CheckCheck size={18} />
            </button>
          </div>
        </header>

        {/* Notification List */}
        <div className="space-y-4">
          {notifications.map((item) => (
            <div
              key={item.id}
              className={`p-4 rounded-xl border shadow-md transition cursor-pointer 
              ${
                item.unread
                  ? "bg-white border-purple-300"
                  : "bg-gray-50 border-gray-200"
              }
              hover:shadow-lg`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-medium">{item.title}</h3>
                  <p className="text-sm text-gray-600">{item.text}</p>
                </div>

                {!item.unread && (
                  <MailX size={18} className="text-gray-400" />
                )}
              </div>

              <p className="text-xs text-gray-500 mt-2">{item.time}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
