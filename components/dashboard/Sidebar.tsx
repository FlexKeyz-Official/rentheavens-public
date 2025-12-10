"use client";

import Link from "next/link";
import { Home, Heart, Bell, User } from "lucide-react";
import { useTranslations } from "@/components/LanguageProvider";

export default function Sidebar() {
  const { t } = useTranslations();

  return (
    <aside className="hidden md:flex flex-col w-64 bg-black/40 backdrop-blur-xl border-r border-white/10 p-5 pt-8 gap-8 sticky top-0 min-h-screen">
      <h2 className="text-2xl font-bold">{t ? t('Dashboard') : 'Dashboard'}</h2>

      <nav className="flex flex-col gap-4 text-gray-300">
        <Link href="/dashboard" className="hover:text-white flex gap-2 items-center">
          <Home size={20} /> {t ? t('Home') : 'Home'}
        </Link>
        <Link href="/dashboard/favorites" className="hover:text-white flex gap-2 items-center">
          <Heart size={20} /> {t ? t('Favorites') : 'Favorites'}
        </Link>
        <Link href="/dashboard/alerts" className="hover:text-white flex gap-2 items-center">
          <Bell size={20} /> {t ? t('Alerts') : 'Alerts'}
        </Link>
        <Link href="/dashboard/profile" className="hover:text-white flex gap-2 items-center">
          <User size={20} /> {t ? t('Profile') : 'Profile'}
        </Link>
      </nav>
    </aside>
  );
}
