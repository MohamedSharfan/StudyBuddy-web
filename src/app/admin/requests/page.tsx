import { redirect } from "next/navigation";

/** The old per-subject unlock requests: students now ask through Premium (Admin → Premium). */
export default function AdminRequests() {
  redirect("/admin/premium");
}
