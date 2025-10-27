"use client";

import { User, Camera, Mail, Phone, MapPin, Save } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

export default function ProfileInfoPage() {
  const [name, setName] = useState("Ishmael Cudjoe");
  const [email, setEmail] = useState("ishmael@example.com");
  const [phone, setPhone] = useState("+233 542 000 000");
  const [location, setLocation] = useState("Accra, Ghana");

  return (
    <div className="min-h-screen bg-gray-50 pt-24 px-4 pb-20">
      <div className="max-w-3xl mx-auto">
        
        {/* Page Header */}
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
          <User size={28} className="text-purple-600" />
          Profile Information
        </h1>
        <p className="text-gray-500 mt-1">
          Keep your personal details up to date
        </p>

        {/* Card Container */}
        <div className="mt-8 bg-white shadow-md rounded-2xl p-6">
          
          {/* Profile Photo */}
          <div className="flex items-center gap-5">
            <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-purple-500">
              <Image
                src="https://i.pravatar.cc/150?img=3"
                alt="User avatar"
                fill
                className="object-cover"
              />
            </div>
            <button className="flex items-center gap-2 text-purple-600 hover:text-purple-700 font-medium">
              <Camera size={18} />
              Change Photo
            </button>
          </div>

          {/* Form */}
          <div className="mt-6 space-y-5">
            <div>
              <label className="text-gray-600 text-sm font-medium">Full Name</label>
              <div className="flex items-center gap-3 mt-1 bg-gray-100 p-3 rounded-lg">
                <User size={18} className="text-gray-400" />
                <input
                  type="text"
                  className="flex-1 bg-transparent outline-none text-gray-800"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-gray-600 text-sm font-medium">Email</label>
              <div className="flex items-center gap-3 mt-1 bg-gray-100 p-3 rounded-lg">
                <Mail size={18} className="text-gray-400" />
                <input
                  type="email"
                  className="flex-1 bg-transparent outline-none text-gray-800"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-gray-600 text-sm font-medium">Phone Number</label>
              <div className="flex items-center gap-3 mt-1 bg-gray-100 p-3 rounded-lg">
                <Phone size={18} className="text-gray-400" />
                <input
                  type="text"
                  className="flex-1 bg-transparent outline-none text-gray-800"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-gray-600 text-sm font-medium">Location</label>
              <div className="flex items-center gap-3 mt-1 bg-gray-100 p-3 rounded-lg">
                <MapPin size={18} className="text-gray-400" />
                <input
                  type="text"
                  className="flex-1 bg-transparent outline-none text-gray-800"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="mt-8 flex justify-end">
            <button className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-medium transition">
              <Save size={18} />
              Save Changes
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
