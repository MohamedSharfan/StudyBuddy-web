import type { Viewport } from "next";
import { AdminSidebar, AdminTopBar } from "@/components/admin/AdminNav";
import { PandaLauncher } from "@/components/panda/PandaLauncher";
import { canUsePanda } from "@/lib/panda/access";
import { requireAdmin, getDb } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import "./admin.css";

export const metadata = { title: { default: "Admin", template: "%s · Admin · StudyBuddy" }, robots: { index: false } };

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#16161b" },
  ],
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireAdmin();
  const supabase = await getDb();
  // Badge on Premium: students who asked to unlock and aren't unlocked yet.
  // Badge on Reviews: reviews waiting for approval (0 until the reviews migration runs).
  const [{ data: premiumStats }, { count: reviews }, settings] = await Promise.all([
    supabase.rpc("admin_premium_stats"),
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending"),
    getSettings(),
  ]);
  const count = (premiumStats as { requested?: number } | null)?.requested ?? 0;
  const who = { name: viewer.profile?.display_name ?? "Admin", email: viewer.email, avatarUrl: viewer.profile?.avatar_url };

  return (
    <div className="admin-ui min-h-dvh lg:pl-[240px]">
      <AdminSidebar pending={count ?? 0} reviews={reviews ?? 0} who={who} />
      <AdminTopBar pending={count ?? 0} reviews={reviews ?? 0} who={who} />
      <main className="mx-auto w-full max-w-[1280px] min-w-0 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">{children}</main>
      {(await canUsePanda(viewer, settings)) && <PandaLauncher firstName={who.name.split(" ")[0]} variant="admin" />}
    </div>
  );
}
