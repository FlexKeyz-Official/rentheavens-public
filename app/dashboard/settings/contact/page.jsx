"use client";

export default function ContactSettings() {
  return (
    <div className="pt-24 pb-20 px-6 max-w-3xl mx-auto">
      <h1 className="text-3xl font-semibold mb-6">Contact Information</h1>

      {/* Email */}
      <div className="bg-white rounded-2xl p-5 shadow-sm mb-4">
        <label className="block text-gray-600 text-sm mb-1">Email</label>
        <input
          type="email"
          defaultValue="user@example.com"
          className="w-full border border-gray-300 rounded-lg p-2 focus:border-purple-600 focus:ring-purple-600 outline-none"
        />
      </div>

      {/* Phone */}
      <div className="bg-white rounded-2xl p-5 shadow-sm mb-8">
        <label className="block text-gray-600 text-sm mb-1">Phone Number</label>
        <input
          type="tel"
          defaultValue="+233 501 234 567"
          className="w-full border border-gray-300 rounded-lg p-2 focus:border-purple-600 focus:ring-purple-600 outline-none"
        />
      </div>

      <button className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-medium shadow-md transition">
        Save Changes
      </button>
    </div>
  );
}
