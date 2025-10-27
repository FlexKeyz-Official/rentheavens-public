"use client";

import Link from "next/link";
import { Home, Heart, Bell, User } from "lucide-react";

export default function Sidebar() {
  return (
    <aside className="hidden md:flex flex-col w-64 bg-black/40 backdrop-blur-xl border-r border-white/10 p-5 pt-8 gap-8">
      <h2 className="text-2xl font-bold">Dashboard</h2>

      <nav className="flex flex-col gap-4 text-gray-300">
        <Link href="/dashboard" className="hover:text-white flex gap-2 items-center">
          <Home size={20} /> Home
        </Link>
        <Link href="/dashboard/favorites" className="hover:text-white flex gap-2 items-center">
          <Heart size={20} /> Favorites
        </Link>
        <Link href="/dashboard/alerts" className="hover:text-white flex gap-2 items-center">
          <Bell size={20} /> Alerts
        </Link>
        <Link href="/dashboard/profile" className="hover:text-white flex gap-2 items-center">
          <User size={20} /> Profile
        </Link>
      </nav>
    </aside>
  );
}
