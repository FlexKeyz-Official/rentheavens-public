// app/dashboard/page.tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth";
import OverviewPage from "./overview/page";

export default async function DashboardHomePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("rh_token")?.value;
  const decoded = token ? verifyToken(token) : null;

  // If no valid token, redirect to login
  if (!decoded) redirect("/auth/login");

  return <OverviewPage />;
}
