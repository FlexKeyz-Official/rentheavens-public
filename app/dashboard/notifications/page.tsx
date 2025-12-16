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
        
        // Auto-mark all unread notifications as read after a short delay
        const unreadIds = (data.notifications || [])
          .filter((n: any) => !n.read)
          .map((n: any) => n.id);
        
        if (unreadIds.length > 0) {
          // Mark them as read after 2 seconds (user has seen them)
          setTimeout(async () => {
            if (!mounted) return;
            for (const id of unreadIds) {
              try {
                await fetch('/api/notifications', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ id }),
                });
              } catch (e) {
                // ignore individual failures
              }
            }
            // Update local state to reflect read status
            if (mounted) {
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
            }
          }, 2000);
        }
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

  async function markAllRead() {
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      });
      if (res.ok) {
        setNotifications((n) => n.map((x) => ({ ...x, read: true })));
      }
    } catch (err) {
      console.error('Failed to mark all read', err);
    }
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-gray-100 text-gray-800">
      <div className="max-w-4xl mx-auto px-4 pb-16">
        {/* Page Header */}
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-semibold flex items-center gap-2">
            <Bell size={26} /> Notifications
            {unreadCount > 0 && (
              <span className="text-sm bg-red-500 text-white px-2 py-0.5 rounded-full">
                {unreadCount} new
              </span>
            )}
          </h1>

          <div className="flex gap-2">
            <button className="bg-white p-2 rounded-lg shadow hover:bg-gray-50 transition">
              <Search size={18} />
            </button>
            <button className="bg-white p-2 rounded-lg shadow hover:bg-gray-50 transition">
              <Filter size={18} />
            </button>
            <button
              onClick={markAllRead}
              disabled={unreadCount === 0}
              className={`p-2 rounded-lg shadow transition flex items-center gap-1 ${
                unreadCount > 0
                  ? 'bg-purple-600 text-white hover:bg-purple-700'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
              title="Mark all as read"
            >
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
