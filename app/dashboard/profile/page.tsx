"use client";

import { User, Mail, Phone, Edit3, Upload, MapPin } from "lucide-react";

export default function ProfilePage() {
  return (
    <div className="pt-24 min-h-screen bg-gray-100">
      <div className="max-w-4xl mx-auto px-4 pb-20">

        {/* Header */}
        <header className="mb-10">
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
            <User size={28} className="text-purple-600" />
            Profile & Identity
          </h1>
          <p className="text-gray-600 text-sm mt-1">
            Manage how others see you on RentGhana
          </p>
        </header>

        {/* Avatar Section */}
        <section className="bg-white rounded-2xl shadow-md p-6 mb-10 flex flex-col sm:flex-row gap-8 items-center">
          <div className="relative">
            <img
              src="https://via.placeholder.com/140"
              alt="Profile Avatar"
              className="w-36 h-36 rounded-full object-cover border-4 border-purple-600"
            />
            <label className="absolute bottom-1 right-1 bg-purple-600 hover:bg-purple-700 p-2 rounded-full cursor-pointer transition">
              <Upload size={18} className="text-white" />
              <input type="file" className="hidden" />
            </label>
          </div>

          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-800">
              Ishmael Cudjoe
            </h2>
            <p className="text-gray-500">Tenant & Buyer</p>

            <button className="mt-3 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-xl text-sm transition flex items-center gap-2">
              <Edit3 size={16} />
              Edit Profile
            </button>
          </div>
        </section>

        {/* Personal Info Form */}
        <section className="bg-white rounded-2xl shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Personal Information
          </h3>

          <form className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="text-sm font-medium text-gray-700">Full Name</label>
              <input
                type="text"
                defaultValue="Ishmael Cudjoe"
                className="input-style"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Email</label>
              <div className="flex items-center gap-2">
                <Mail size={16} className="text-gray-500" />
                <input
                  type="email"
                  defaultValue="example@mail.com"
                  className="input-style"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Phone</label>
              <div className="flex items-center gap-2">
                <Phone size={16} className="text-gray-500" />
                <input
                  type="text"
                  defaultValue="+233 24 000 0000"
                  className="input-style"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Location</label>
              <div className="flex items-center gap-2">
                <MapPin size={16} className="text-gray-500" />
                <input
                  type="text"
                  defaultValue="Accra, Ghana"
                  className="input-style"
                />
              </div>
            </div>
          </form>

          <button className="mt-6 bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl text-sm font-medium transition">
            Save Changes
          </button>
        </section>

      </div>
    </div>
  );
}
