"use client";

import { FileText, Clock, CheckCircle, XCircle } from "lucide-react";

const applications = [
  {
    id: 1,
    title: "3 Bedroom Apartment",
    location: "East Legon, Accra",
    status: "Pending",
  },
  {
    id: 2,
    title: "Cozy Studio",
    location: "Osu, Accra",
    status: "Approved",
  },
  {
    id: 3,
    title: "Student Hostel",
    location: "KNUST, Kumasi",
    status: "Declined",
  },
];

const statusStyles: any = {
  Pending: "bg-yellow-100 text-yellow-700",
  Approved: "bg-green-100 text-green-700",
  Declined: "bg-red-100 text-red-700",
};

const statusIcon: any = {
  Pending: <Clock size={18} />,
  Approved: <CheckCircle size={18} />,
  Declined: <XCircle size={18} />,
};

export default function ApplicationsPage() {
  const hasApps = applications.length > 0;

  return (
    <section className="w-full h-[85vh] bg-white rounded-xl shadow-lg p-6 overflow-y-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Applications</h2>

      {!hasApps && (
        <div className="flex flex-col items-center justify-center h-full text-gray-500">
          <FileText size={50} className="opacity-60" />
          <p className="mt-4 text-lg font-medium">
            You haven't applied for any rentals yet
          </p>
        </div>
      )}

      {hasApps && (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app.id}
              className="flex justify-between items-center bg-gray-50 px-4 py-4 rounded-xl shadow-sm hover:shadow transition"
            >
              <div>
                <h3 className="font-semibold text-gray-800">{app.title}</h3>
                <p className="text-sm text-gray-500">{app.location}</p>
              </div>

              <div
                className={`flex items-center gap-2 text-sm font-medium px-3 py-1 rounded-full ${statusStyles[app.status]}`}
              >
                {statusIcon[app.status]}
                <span>{app.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
