"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  MessageSquare,
  Heart,
  FileText,
  Settings,
  Shield,
  Bell,
  Menu,
  X,
  Users,
} from "lucide-react";
import { Calendar } from "lucide-react";

import DashboardHeader from "@/components/dashboard/DashboardHeader";

type BadgeCounts = {
  messages: number;
  notifications: number;
};

const menu = [
  { name: "Overview", href: "/dashboard/overview", icon: LayoutDashboard, badgeKey: null },
  { name: "Messages", href: "/dashboard/messages", icon: MessageSquare, badgeKey: "messages" as const },
  { name: "Favorites", href: "/dashboard/favorites", icon: Heart, badgeKey: null },
  { name: "Reservations", href: "/dashboard/reservations", icon: Calendar, badgeKey: null },
  { name: "Applications", href: "/dashboard/applications", icon: FileText, badgeKey: null },
  { name: "Ambassador", href: "/dashboard/ambassador", icon: Users, badgeKey: null },
  { name: "Settings", href: "/dashboard/settings", icon: Settings, badgeKey: null },
  { name: "Security", href: "/dashboard/security", icon: Shield, badgeKey: null },
  { name: "Notifications", href: "/dashboard/notifications", icon: Bell, badgeKey: "notifications" as const },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [badges, setBadges] = useState<BadgeCounts>({ messages: 0, notifications: 0 });

  // Fetch badge counts for sidebar
  useEffect(() => {
    const fetchBadges = async () => {
      try {
        // Fetch unread notifications count
        const notifRes = await fetch("/api/notifications?unreadOnly=true", { credentials: "include" });
        let unreadNotifs = 0;
        if (notifRes.ok) {
          const data = await notifRes.json();
          unreadNotifs = data.unreadCount || data.notifications?.length || 0;
        }

        // Fetch unread messages count
        const chatsRes = await fetch("/api/chats", { credentials: "include" });
        let unreadMessages = 0;
        if (chatsRes.ok) {
          const data = await chatsRes.json();
          unreadMessages = data.unreadCount || 0;
        }

        setBadges({ messages: unreadMessages, notifications: unreadNotifs });
      } catch (err) {
        console.error("Failed to fetch badge counts:", err);
      }
    };

    fetchBadges();
    const interval = setInterval(fetchBadges, 30000);
    return () => clearInterval(interval);
  }, [pathname]); // Re-fetch when pathname changes (user navigates)

  // Listen for badge update events (dispatched by Navbar) to update sidebar immediately
  useEffect(() => {
    const onBadgeUpdate = (e: Event) => {
      try {
        const detail = (e as CustomEvent).detail || {};
        const messages = Number(detail.messages || 0);
        const notifications = Number(detail.notifications || 0);
        setBadges((prev) => ({ messages: messages ?? prev.messages, notifications: notifications ?? prev.notifications }));
      } catch (err) {
        // ignore
      }
    };

    window.addEventListener("rh:badge-update", onBadgeUpdate as EventListener);
    return () => window.removeEventListener("rh:badge-update", onBadgeUpdate as EventListener);
  }, []);

  return (
    <div className="relative flex w-full min-h-screen bg-gray-100">
      {/* Overlay for mobile */}
      {open && <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setOpen(false)} />}

      {/* Sidebar */}
      <aside
        style={{ paddingTop: 'var(--nav-height, 60px)' }}
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg
          transform transition-transform duration-300 ease-in-out
          ${open ? "translate-x-0" : "-translate-x-full"}
          md:sticky md:top-0 md:translate-x-0
          flex flex-col min-h-screen md:min-h-[calc(100vh-var(--nav-height,60px))]
        `}
      >
        <div className="flex-1 overflow-y-auto px-6 py-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-purple-600">Dashboard</h2>
            <button className="md:hidden text-gray-700 hover:text-gray-900" onClick={() => setOpen(false)}>
              <X size={22} />
            </button>
          </div>

          <nav className="flex flex-col gap-1">
            {menu.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              const badgeCount = item.badgeKey ? badges[item.badgeKey] : 0;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between px-4 py-3 rounded-lg font-medium transition-colors
                    ${
                      active ? "bg-purple-600 text-white" : "text-gray-700 hover:bg-gray-100"
                    }
                  `}
                  onClick={() => setOpen(false)}
                >
                  <div className="flex items-center gap-3">
                    <Icon size={20} />
                    <span>{item.name}</span>
                  </div>
                  {badgeCount > 0 && (
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center ${
                      active ? "bg-white text-purple-600" : "bg-red-500 text-white"
                    }`}>
                      {badgeCount > 99 ? "99+" : badgeCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Mobile menu toggle (purple) — hide on landlord listings page so the header's black/white button is used */}
      {pathname !== '/dashboard/landlord/listings' && (
        <button
          style={{ top: 'calc(var(--nav-height, 60px) + 10px)' }}
          className="fixed left-4 z-40 p-2.5 rounded-lg bg-purple-600 text-white md:hidden
            hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 shadow-lg"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
        >
          <Menu size={24} />
        </button>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Dashboard header */}
        <DashboardHeader onOpenSidebar={() => setOpen(true)} />

        {/* Page content */}
        <main className="flex-1 px-4 py-4 md:px-8 md:py-6 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
