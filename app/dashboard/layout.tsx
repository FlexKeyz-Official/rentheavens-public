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
  Calendar,
  Users,
} from "lucide-react";

const userMenu = [
  { name: "Overview", href: "/dashboard/overview", icon: LayoutDashboard },
  { name: "Messages", href: "/dashboard/messages", icon: MessageSquare },
  { name: "Favorites", href: "/dashboard/favorites", icon: Heart },
  { name: "Reservations", href: "/dashboard/reservations", icon: Calendar },
  { name: "Applications", href: "/dashboard/applications", icon: FileText },
  { name: "Ambassador", href: "/dashboard/ambassador", icon: Users },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
  { name: "Security", href: "/dashboard/security", icon: Shield },
  { name: "Notifications", href: "/dashboard/notifications", icon: Bell },
];

const landlordMenu = [
  { name: "Overview", href: "/dashboard/overview", icon: LayoutDashboard },
  { name: "Conversations", href: "/dashboard/landlord", icon: MessageSquare },
  { name: "Reservations", href: "/dashboard/landlord/reservations", icon: Calendar },
  { name: "My Listings", href: "/dashboard/landlord/listings", icon: LayoutDashboard },
  { name: "Notifications", href: "/dashboard/notifications", icon: Bell },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
];

import DashboardHeader from "@/components/dashboard/DashboardHeader";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isAmbassador, setIsAmbassador] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function fetchUser() {
      try {
        const res = await fetch('/api/me', { credentials: 'include' });
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        setUserRole(data.user?.role || 'USER');
        setIsAmbassador(Boolean(data.user?.isAmbassador));
      } catch (err) {
        console.error('Failed to fetch user role', err);
      } finally {
        setLoading(false);
      }
    }
    fetchUser();
    return () => { mounted = false };
  }, []);

  // Build menu based on role; if a landlord is also an ambassador, include Ambassador tab
  let menu = userRole === 'LANDLORD' ? [...landlordMenu] : [...userMenu];
  if (isAmbassador) {
    const hasAmb = menu.some((m) => m.href === '/dashboard/ambassador');
    if (!hasAmb) {
      // insert Ambassador after Applications/Reservations where appropriate
      const insertAt = Math.min(3, menu.length);
      menu.splice(insertAt, 0, { name: 'Ambassador', href: '/dashboard/ambassador', icon: Users });
    }
  }

  return (
    <div className="relative flex w-full min-h-screen bg-gray-100">
      {/* Overlay for mobile */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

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
        {/* Sidebar content wrapper with scrolling */}
        <div className="flex-1 overflow-y-auto px-6 py-8">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-purple-600">Dashboard</h2>
            <button
              className="md:hidden text-gray-700 hover:text-gray-900"
              onClick={() => setOpen(false)}
            >
              <X size={22} />
            </button>
          </div>

          {/* Menu */}
          <nav className="flex flex-col gap-1">
            {menu.map((item) => {
              const Icon = item.icon;
              // Make the Conversations item ("/dashboard/landlord") only active
              // when the pathname is exactly that route. For other items allow
              // prefix matching so subpages remain active.
              let active = false;
              if (item.href === '/dashboard/landlord') {
                active = pathname === item.href;
              } else {
                active = pathname === item.href || pathname.startsWith(item.href + '/');
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors
                    ${
                      active
                        ? "bg-purple-600 text-white"
                        : "text-gray-700 hover:bg-gray-100"
                    }
                  `}
                  onClick={() => setOpen(false)}
                >
                  <Icon size={20} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>


      {/* Main content wrapper */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Header */}
        <DashboardHeader onOpenSidebar={() => setOpen(true)} />
        
        {/* Main content */}
        <main className="flex-1 px-4 py-4 md:px-8 md:py-6 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}