"use client";
import { Menu, UserCircle } from "lucide-react";

export default function DashboardHeader() {
  return (
    <header className="w-full py-4 px-6 flex items-center justify-between bg-black/30 backdrop-blur-xl border-b border-white/10">
      <Menu className="md:hidden" size={26} />

      <div className="flex items-center gap-3">
        <p className="text-sm opacity-80">Hi, welcome back</p>
        <UserCircle size={32} className="text-white" />
      </div>
    </header>
  );
}
