"use client";

import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";
import MessagesPage from "../../dashboard/messages/page";

export default function AdminMessagesPage() {
  return (
    <DashboardLayoutAdmin>
      <div className="container mx-auto">
        <MessagesPage />
      </div>
    </DashboardLayoutAdmin>
  );
}
