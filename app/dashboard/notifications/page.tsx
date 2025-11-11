"use client";

import { Bell, Search, CheckCheck, MailX, Filter } from "lucide-react";
import { useEffect, useState } from "react";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetch('/api/notifications');
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        setNotifications(data.notifications || []);
      } catch (err) {
        console.error('Failed to load notifications', err);
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => { mounted = false };
  }, []);

  async function markRead(id: string) {
    try {
      const res = await fetch('/api/notifications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
      if (res.ok) {
        setNotifications((n) => n.map((x) => (x.id === id ? { ...x, read: true } : x)));
      }
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  }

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
          {loading && <div>Loading...</div>}
          {!loading && notifications.map((item) => (
            <div
              key={item.id}
              className={`p-4 rounded-xl border shadow-md transition cursor-pointer ${item.read ? 'bg-gray-50 border-gray-200' : 'bg-white border-purple-300'} hover:shadow-lg`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-medium">{item.type || 'Notification'}</h3>
                  <p className="text-sm text-gray-600">{item.message}</p>
                </div>

                {!item.read && (
                  <button onClick={() => markRead(item.id)} className="text-sm text-indigo-600">Mark read</button>
                )}
              </div>

              <p className="text-xs text-gray-500 mt-2">{new Date(item.createdAt).toLocaleString()}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
