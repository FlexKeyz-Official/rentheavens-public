"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Menu,
  X,
  LayoutDashboard,
  Settings,
  Home,
  CheckCircle,
  LogOut,
  Users,
  Wallet,
  MessageSquare,
} from "lucide-react";

type Props = {
  children: React.ReactNode;
};

type NotificationCounts = {
  reservations: number;
  approvals: number;
  listings: number;
  messages?: number;
  withdrawals: number;
  total: number;
};

export default function DashboardLayoutAdmin({ children }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [counts, setCounts] = useState<NotificationCounts>({
    reservations: 0,
    approvals: 0,
    listings: 0,
    withdrawals: 0,
    total: 0,
  });

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        // Try local API first
        let res = await fetch("/api/admin/notification-counts", {
          credentials: "include",
        });

        // If local fails (e.g. local DB unreachable), try production API fallback
        if (!res.ok) {
          const prod = process.env.NEXT_PUBLIC_BASE_URL || "https://rentheavens.com";
          try {
            res = await fetch(`${prod}/api/admin/notification-counts`, {
              credentials: "include",
            });
          } catch (e) {
            // ignore
          }
        }

        if (res && res.ok) {
          const data = await res.json();
          setCounts({
            reservations: data.reservations || 0,
            approvals: data.approvals || 0,
            listings: data.listings || 0,
            withdrawals: data.withdrawals || 0,
            total: data.total || 0,
            messages: data.messages || 0,
          });
        }
      } catch (error) {
        console.error("Failed to fetch notification counts:", error);
      }
    };

    fetchCounts();
    // Refresh counts every 30 seconds
    const interval = setInterval(fetchCounts, 30000);
    return () => clearInterval(interval);
  }, []);

  const links = [
    {
      href: "/admin",
      label: "Dashboard",
      icon: LayoutDashboard,
      badge: 0,
    },
    {
      href: "/admin/listings/assign-landlord",
      label: "Assign Landlord",
      icon: Users,
      badge: 0,
    },
    {
      href: "/admin/messages",
      label: "Messages",
      icon: MessageSquare,
      badge: 0,
    },
      {
        href: "/admin/reservations",
        label: "Reservations",
        icon: Users,
        badge: counts.reservations,
      },
    {
      href: "/admin/approvals",
      label: "Approvals",
      icon: CheckCircle,
      badge: counts.approvals,
    },
    {
      href: "/admin/listings",
      label: "Pending Listings",
      icon: LayoutDashboard,
      badge: counts.listings,
    },
    {
      href: "/admin/withdrawals",
      label: "Withdrawals",
      icon: Wallet,
      badge: counts.withdrawals,
    },
    {
      href: "/admin/settings",
      label: "Settings",
      icon: Settings,
      badge: 0,
    },
  ];

  return (
    <div className="min-h-screen flex bg-gray-50 text-gray-800 overflow-x-hidden w-full max-w-full">
      {/* Sidebar */}
      <aside
        className={`fixed md:sticky md:top-0 inset-y-0 left-0 z-50 w-64 flex-shrink-0 transform bg-white shadow-xl border-r border-gray-200 flex flex-col p-6 transition-transform duration-300 ease-in-out min-h-screen ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex items-center justify-between mb-8 md:mb-10">
          <h2 className="text-xl font-bold tracking-tight text-gray-800">
            Admin Panel
          </h2>
          <button
            className="md:hidden p-2 rounded hover:bg-gray-100"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex flex-col space-y-2 text-sm font-medium">
          {links.map(({ href, label, icon: Icon, badge }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center justify-between py-2.5 px-3 rounded-lg text-gray-700 hover:bg-purple-50 hover:text-purple-700 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Icon size={18} />
                {label}
              </div>
              {badge > 0 && (
                <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center">
                  {badge > 99 ? "99+" : badge}
                </span>
              )}
            </Link>
          ))}

          <div className="border-t border-gray-200 my-3" />

          <Link
            href="/"
            className="flex items-center gap-3 py-2.5 px-3 rounded-lg text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors"
          >
            <Home size={18} />
            Back to Site
          </Link>
          
          <button
            type="button"
            disabled={loggingOut}
            onClick={async () => {
              try {
                setLoggingOut(true);
                // call server logout endpoint to clear cookie
                const res = await fetch("/api/logout", {
                  method: "POST",
                  credentials: "include",
                });
                // remove client token if present
                if (typeof window !== "undefined") {
                  try {
                    localStorage.removeItem("rh_token_client");
                  } catch (_) {}
                }
                if (res.ok) {
                  // navigate to home or refresh to update auth state
                  router.push("/");
                } else {
                  // fallback: force reload
                  window.location.href = "/";
                }
              } catch (err) {
                console.error("Logout failed:", err);
                window.location.href = "/";
              } finally {
                setLoggingOut(false);
              }
            }}
            className="flex items-center gap-3 py-2.5 px-3 rounded-lg text-red-500 hover:bg-red-50 transition-colors mt-auto"
          >
            <LogOut size={18} />
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </nav>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="w-full bg-white border-b border-gray-200 py-4 px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-gray-800">
              Admin Dashboard
            </h1>
          </div>
          <button
            className="md:hidden p-2 text-gray-600 hover:text-gray-800 relative"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={22} />
            {counts.total > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                {counts.total > 99 ? "99+" : counts.total}
              </span>
            )}
          </button>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}
