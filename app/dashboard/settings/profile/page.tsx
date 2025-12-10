"use client";

import { User, Camera, Mail, Phone, MapPin, Save } from "lucide-react";
import Image from "next/image";
import { useState, useEffect } from "react";

export default function ProfileInfoPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  useEffect(() => {
    let mounted = true;
    async function loadMe() {
      try {
        const res = await fetch('/api/me', { credentials: 'include' });
        if (!res.ok) return;
        const d = await res.json();
        const u = d.user || d;
        if (!mounted) return;
        if (u) {
          const full = `${u.firstName || ''} ${u.lastName || ''}`.trim();
          if (full) setName(full);
          if (u.email) setEmail(u.email);
          if (u.phone) setPhone(u.phone);
          if (u.userLocation) setLocation(u.userLocation);
          if (u.avatarUrl) setAvatarPreview(u.avatarUrl);
        }
      } catch (e) {
        // ignore
      }
    }
    loadMe();
    return () => { mounted = false; };
  }, []);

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
              <img
                src={avatarPreview || "https://i.pravatar.cc/150?img=3"}
                alt="User avatar"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <input
                id="avatar-input"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const url = URL.createObjectURL(f);
                  setAvatarPreview(url);
                  setAvatarFile(f);
                }}
              />
              <button
                onClick={() => document.getElementById('avatar-input')?.click()}
                className="flex items-center gap-2 text-purple-600 hover:text-purple-700 font-medium"
              >
                <Camera size={18} />
                Change Photo
              </button>
              <div className="text-xs text-gray-500 mt-1">Supported: JPG, PNG — preview only (upload later)</div>
            </div>
          </div>

          {/* Form */}
          <div className="mt-6 space-y-5">
            <div>
              <label className="text-gray-600 text-sm font-medium">Full Name</label>
              <div className="flex items-center gap-3 mt-1 bg-gray-100 p-3 rounded-lg">
                <User size={18} className="text-gray-400" />
                <input
                  type="text"
                  placeholder="Enter your full name"
                  className="flex-1 bg-transparent outline-none text-gray-800"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-gray-600 text-sm font-medium">Email</label>
              <div className="flex items-center gap-3 mt-1 bg-gray-200 p-3 rounded-lg">
                <Mail size={18} className="text-gray-400" />
                <input
                  type="email"
                  placeholder="you@example.com"
                  className="flex-1 bg-transparent outline-none text-gray-500 cursor-not-allowed"
                  value={email}
                  disabled
                  title="Email cannot be changed"
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
            </div>

            <div>
              <label className="text-gray-600 text-sm font-medium">Phone Number</label>
              <div className="flex items-center gap-3 mt-1 bg-gray-100 p-3 rounded-lg">
                <Phone size={18} className="text-gray-400" />
                <input
                  type="text"
                  placeholder="e.g. +233 20 000 0000"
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
                  placeholder="City, Country"
                  className="flex-1 bg-transparent outline-none text-gray-800"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="mt-8 flex justify-end">
            <button
              onClick={async () => {
                setSaving(true);
                setMessage("");
                try {
                  const names = (name || "").trim().split(/\s+/);
                  const firstName = names.shift() || "";
                  const lastName = names.join(" ") || "";

                  // Upload avatar to R2 if a new file was selected
                  if (avatarFile) {
                    const formData = new FormData();
                    formData.append('file', avatarFile);
                    const uploadRes = await fetch('/api/upload/avatar', {
                      method: 'POST',
                      credentials: 'include',
                      body: formData,
                    });
                    const uploadData = await uploadRes.json();
                    if (!uploadRes.ok) {
                      setMessage(uploadData?.error || 'Avatar upload failed');
                      setSaving(false);
                      return;
                    }
                    // Update preview with the permanent URL
                    setAvatarPreview(uploadData.url);
                    setAvatarFile(null);
                  }

                  const res = await fetch('/api/me', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ firstName, lastName, phone, userLocation: location })
                  });

                  const data = await res.json();
                  if (!res.ok) {
                    setMessage(data?.error || 'Failed to save');
                    setSaving(false);
                    return;
                  }

                  setMessage('Saved successfully');
                } catch (e: any) {
                  setMessage(e?.message || 'Failed to save');
                } finally {
                  setSaving(false);
                }
              }}
              className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-medium transition"
              disabled={saving}
            >
              <Save size={18} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
          {message && (
            <div className={`mt-3 text-sm ${message.toLowerCase().includes('fail') || message.toLowerCase().includes('error') ? 'text-red-600' : 'text-green-600'}`}>
              {message}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
