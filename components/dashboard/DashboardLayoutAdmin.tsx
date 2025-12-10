"use client";

import React, { useState } from "react";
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
} from "lucide-react";

type Props = {
  children: React.ReactNode;
};

export default function DashboardLayoutAdmin({ children }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const links = [
    {
      href: "/admin",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      href: "/admin/listings/assign-landlord",
      label: "Assign Landlord",
      icon: Users,
    },
      {
        href: "/admin/reservations",
        label: "Reservations",
        icon: Users,
      },
    {
      href: "/admin/approvals",
      label: "Approvals",
      icon: CheckCircle,
    },
    {
      href: "/admin/withdrawals",
      label: "Withdrawals",
      icon: Wallet,
    },
    {
      href: "/admin/settings",
      label: "Settings",
      icon: Settings,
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
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 py-2.5 px-3 rounded-lg text-gray-700 hover:bg-purple-50 hover:text-purple-700 transition-colors"
            >
              <Icon size={18} />
              {label}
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
          <h1 className="text-lg font-semibold text-gray-800">
            Admin Dashboard
          </h1>
          <button
            className="md:hidden p-2 text-gray-600 hover:text-gray-800"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={22} />
          </button>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}
