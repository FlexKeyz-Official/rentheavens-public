import { redirect } from "next/navigation";

export default function AdminApprovalsPage() {
  // Redirect to the pending applications admin UI
  redirect("/admin/pending/applications");
}
