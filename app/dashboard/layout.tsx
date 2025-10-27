"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  MessageSquare,
  Heart,
  FileText,
  Settings,
  Shield,
  Bell
} from "lucide-react";

const menu = [
  { name: "Overview", href: "/dashboard/overview", icon: LayoutDashboard },
  { name: "Messages", href: "/dashboard/messages", icon: MessageSquare },
  { name: "Favorites", href: "/dashboard/favorites", icon: Heart },
  { name: "Applications", href: "/dashboard/applications", icon: FileText },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
  { name: "Security", href: "/dashboard/security", icon: Shield },
  { name: "Notifications", href: "/dashboard/notifications", icon: Bell },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex w-full min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-lg px-6 py-8 hidden md:flex flex-col gap-6">
        <h2 className="text-xl font-bold text-purple-600">My Dashboard</h2>

        {/* Menu */}
        <nav className="flex flex-col gap-1">
          {menu.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition
                  ${active ? "bg-purple-600 text-white" : "text-gray-700 hover:bg-gray-200"}
                `}
              >
                <Icon size={20} />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
