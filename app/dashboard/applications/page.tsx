"use client";
import { Briefcase, Clock, CheckCircle, XCircle } from "lucide-react";

export default function ApplicationsPage() {
  const applications = [
    {
      id: 1,
      role: "Frontend Developer",
      company: "TechBloom",
      status: "Pending",
      icon: <Clock className="w-5 h-5" />,
    },
    {
      id: 2,
      role: "UI/UX Designer",
      company: "PixelCraft",
      status: "Reviewed",
      icon: <CheckCircle className="w-5 h-5" />,
    },
    {
      id: 3,
      role: "Backend Developer",
      company: "CodeNest",
      status: "Shortlisted",
      icon: <CheckCircle className="w-5 h-5" />,
    },
    {
      id: 4,
      role: "Mobile Engineer",
      company: "AppHive",
      status: "Rejected",
      icon: <XCircle className="w-5 h-5" />,
    },
  ];

  const statusColor = (status: string) => {
    switch (status) {
      case "Pending":
        return "text-yellow-400";
      case "Reviewed":
        return "text-blue-400";
      case "Shortlisted":
        return "text-green-400";
      case "Rejected":
        return "text-red-400";
      default:
        return "text-gray-300";
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground p-8">
      <h1 className="text-3xl font-bold mb-6">Your Applications</h1>

      <div className="grid md:grid-cols-2 gap-6">
        {applications.map((app) => (
          <div
            key={app.id}
            className="bg-white/10 backdrop-blur-xl border border-white/20
                       rounded-3xl p-6 transition transform hover:scale-[1.02]
                       hover:shadow-2xl cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <h2 className="text-lg font-bold">{app.role}</h2>
                <p className="text-sm opacity-80">{app.company}</p>
              </div>
              <span className={statusColor(app.status)}>
                {app.icon}
              </span>
            </div>

            <p className="mt-4 text-sm opacity-70">
              Status: {app.status}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
