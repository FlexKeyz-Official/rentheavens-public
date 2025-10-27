"use client";

import { User, Mail, Globe, Phone } from "lucide-react";

export default function SettingsPage() {
  return (
    <section className="w-full h-[85vh] bg-white rounded-xl shadow-lg p-6 overflow-y-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Account Settings</h2>

      <form className="space-y-6 max-w-xl">
        {/* Full Name */}
        <div className="space-y-1">
          <label className="text-sm text-gray-600 font-medium flex items-center gap-2">
            <User size={16} />
            Full Name
          </label>
          <input
            type="text"
            defaultValue="Ishmael Cudjoe"
            className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
          />
        </div>

        {/* Email */}
        <div className="space-y-1">
          <label className="text-sm text-gray-600 font-medium flex items-center gap-2">
            <Mail size={16} />
            Email Address
          </label>
          <input
            type="email"
            defaultValue="user@example.com"
            className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
          />
        </div>

        {/* Phone */}
        <div className="space-y-1">
          <label className="text-sm text-gray-600 font-medium flex items-center gap-2">
            <Phone size={16} />
            Phone Number
          </label>
          <input
            type="tel"
            defaultValue="+233 123 456 789"
            className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
          />
        </div>

        {/* Country */}
        <div className="space-y-1">
          <label className="text-sm text-gray-600 font-medium flex items-center gap-2">
            <Globe size={16} />
            Country
          </label>
          <select className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none">
            <option>Ghana</option>
            <option>Nigeria</option>
            <option>Kenya</option>
            <option>South Africa</option>
          </select>
        </div>

        {/* Save Button */}
        <button
          type="submit"
          className="bg-purple-600 hover:bg-purple-700 text-white font-medium px-6 py-3 rounded-lg transition"
        >
          Save Changes
        </button>
      </form>
    </section>
  );
}
