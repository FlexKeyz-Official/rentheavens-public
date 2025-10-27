"use client";

import { User, ShieldCheck, Bell, Lock, CreditCard, Globe } from "lucide-react";
import Link from "next/link";

export default function SettingsPage() {
  const cards = [
    {
      title: "Profile Info",
      icon: User,
      href: "/dashboard/settings/profile",
      desc: "Manage your personal details"
    },
    {
      title: "Security",
      icon: ShieldCheck,
      href: "/dashboard/security",
      desc: "Passwords, login & protection"
    },
    {
      title: "Notifications",
      icon: Bell,
      href: "/dashboard/notifications",
      desc: "Alerts and preferences"
    },
    {
      title: "Privacy",
      icon: Lock,
      href: "/dashboard/settings/privacy",
      desc: "Control your data and sharing"
    },
    {
      title: "Payment Methods",
      icon: CreditCard,
      href: "/dashboard/settings/payments",
      desc: "Saved cards and billing"
    },
    {
      title: "Language & Region",
      icon: Globe,
      href: "/dashboard/settings/language",
      desc: "Localization settings"
    },
  ];

  return (
    <div className="pt-24 pb-16 px-4 min-h-screen bg-gray-100 text-gray-900">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Settings</h1>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {cards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="
                bg-white hover:shadow-xl transition-all duration-200
                border border-gray-200 rounded-2xl p-6 group
              "
            >
              <div className="flex items-center gap-3 mb-3">
                <card.icon
                  size={26}
                  className="text-purple-600 group-hover:scale-110 transition-transform"
                />
                <h2 className="text-lg font-semibold">{card.title}</h2>
              </div>
              <p className="text-sm text-gray-600">{card.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
