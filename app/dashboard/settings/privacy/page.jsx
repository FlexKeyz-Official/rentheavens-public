"use client";

import { ShieldCheck, EyeOff, Lock } from "lucide-react";
import { useState } from "react";

export default function PrivacySettingsPage() {
  const [settings, setSettings] = useState({
    profileVisibility: true,
    showEmail: false,
    showPhone: false,
    searchEngine: false,
  });

  const toggle = (field) => {
    setSettings((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-24 px-4 pb-20">
      <div className="max-w-3xl mx-auto">
        
        {/* Page Header */}
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
          <ShieldCheck size={28} className="text-purple-600" />
          Privacy Controls
        </h1>
        <p className="text-gray-500 mt-1">
          Manage what others can see about you
        </p>

        {/* Card */}
        <div className="mt-8 bg-white shadow-md rounded-2xl p-6 space-y-6">
          
          {/* Setting Item */}
          {[
            {
              id: "profileVisibility",
              title: "Profile Visibility",
              icon: <EyeOff size={18} className="text-purple-600" />,
              text: "Allow others to view your profile and activities.",
            },
            {
              id: "showEmail",
              title: "Show Email",
              icon: <MailIcon />,
              text: "Display your email to landlords and verified users.",
            },
            {
              id: "showPhone",
              title: "Show Phone Number",
              icon: <PhoneIcon />,
              text: "Make your phone number visible on inquiries.",
            },
            {
              id: "searchEngine",
              title: "Search Engine Indexing",
              icon: <Lock size={18} className="text-purple-600" />,
              text: "Allow search engines to index your profile.",
            },
          ].map((item) => (
            <div
              key={item.id}
              className="flex justify-between items-start p-3 bg-gray-100 rounded-xl"
            >
              <div className="flex items-start gap-3">
                {item.icon}
                <div>
                  <h3 className="font-semibold text-gray-800">{item.title}</h3>
                  <p className="text-gray-500 text-sm">{item.text}</p>
                </div>
              </div>

              {/* Toggle */}
              <div
                onClick={() => toggle(item.id)}
                className={`relative w-14 h-7 rounded-full cursor-pointer transition ${
                  settings[item.id]
                    ? "bg-purple-600"
                    : "bg-gray-400"
                }`}
              >
                <div
                  className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow-md transition ${
                    settings[item.id]
                      ? "translate-x-7"
                      : "translate-x-1"
                  }`}
                />
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

function MailIcon() {
  return <EyeOff size={18} className="text-purple-600 rotate-90" />;
}
function PhoneIcon() {
  return <EyeOff size={18} className="text-purple-600 -rotate-90" />;
}
