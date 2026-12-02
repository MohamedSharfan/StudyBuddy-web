import { AdminSidebar, AdminTopBar } from "@/components/admin/AdminNav";
import { requireAdmin, getDb } from "@/lib/session";

export const metadata = { title: { default: "Admin", template: "%s · Admin · StudyBuddy" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireAdmin();
  const supabase = await getDb();
  const { count } = await supabase.from("unlock_requests").select("id", { count: "exact", head: true }).eq("status", "pending");
  const who = { name: viewer.profile?.display_name ?? "Admin", email: viewer.email, avatarUrl: viewer.profile?.avatar_url };

  return (
    <div className="min-h-dvh lg:pl-[250px]">
      <AdminSidebar pending={count ?? 0} who={who} />
      <AdminTopBar pending={count ?? 0} who={who} />
      <main className="px-4 sm:px-6 lg:px-8 py-5 sm:py-8 max-w-[1250px] min-w-0">{children}</main>
    </div>
  );
}
