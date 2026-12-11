import { redirect } from "next/navigation";
import Link from "@/components/ui/Link";
import { ShieldCheck } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getViewer } from "@/lib/session";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Admin sign-in", robots: { index: false, follow: false } };

/** Codes from /auth/callback (Google sign-in and email links), in plain words. */
const ERRORS: Record<string, { text: string; tone: "error" | "info" }> = {
  confirmed_sign_in: { text: "Your email is confirmed. Sign in below with your email and password.", tone: "info" },
  link_expired: { text: "That link has expired or was already used. Sign in below, or ask for a new link.", tone: "error" },
  reset_other_browser: {
    text: "Please open the reset link on the same phone or computer where you asked for it, or ask for a new link below.",
    tone: "error",
  },
  missing_code: { text: "Sign-in didn't finish. Please try again.", tone: "error" },
  failed: { text: "Sign-in didn't work. Please try again.", tone: "error" },
};

/** Admins sign in here with email or Google. Students use /login (name, mobile number and PIN). */
export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; mode?: string }> }) {
  const { next = "/admin", error, mode } = await searchParams;
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/admin";
  const viewer = await getViewer();
  if (viewer?.isAdmin) redirect(safeNext);
  const notice = error ? (Object.hasOwn(ERRORS, error) ? ERRORS[error] : ERRORS.failed) : null;

  return (
    <div className="min-h-dvh flex items-center justify-center p-5">
      <div className="w-full max-w-[420px]">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="glass p-6 sm:p-8">
          <h1 className="display text-2xl font-bold flex items-center gap-2">
            <ShieldCheck size={22} className="text-gold" /> Admin sign-in
          </h1>
          <p className="text-sm text-muted mt-1 mb-6">For StudyBuddy admins only.</p>
          {viewer && (
            <form action="/auth/signout" method="post" role="status" className="mb-4 rounded-xl bg-card-2 border border-gold px-3 py-2 text-sm">
              You&apos;re logged in with a student account.{" "}
              <button className="font-semibold text-lilac underline underline-offset-2">Log out</button> first, then sign in with your admin account.
            </form>
          )}
          {notice && (
            <p role={notice.tone === "error" ? "alert" : "status"} className={`mb-4 rounded-xl bg-card-2 border px-3 py-2 text-sm ${notice.tone === "error" ? "border-lilac" : "border-gold"}`}>
              {notice.text}
            </p>
          )}
          {isSupabaseConfigured ? (
            <LoginForm next={safeNext} initialMode={mode === "forgot" ? "forgot" : "signin"} />
          ) : (
            <p className="text-sm rounded-xl bg-card-2 border border-gold p-3">
              Supabase isn&apos;t configured yet. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>.env.local</code>.
            </p>
          )}
        </div>
        <p className="mt-4 text-center text-sm text-muted">
          A student?{" "}
          <Link href="/login" className="font-semibold text-lilac underline underline-offset-2">
            Log in here
          </Link>
        </p>
      </div>
    </div>
  );
}
