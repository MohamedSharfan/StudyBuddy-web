import { redirect } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getViewer } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; mode?: string }> }) {
  const { next = "/home", error, mode } = await searchParams;
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/home";
  const [viewer, settings] = await Promise.all([getViewer(), getSettings()]);
  if (viewer) redirect(safeNext);
  const phoneLogin = settings.auth.phone;
  const premium = safeNext.startsWith("/premium");

  return (
    <div className="min-h-dvh grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-10 border-r border-line bg-bg-2">
        <Logo />
        <div>
          <h1 className="display text-4xl font-bold leading-tight">Study smarter for your O/L exams.</h1>
          <ul className="text-muted mt-6 space-y-2.5">
            <li>Grade 10 &amp; 11 · Tamil and English medium</li>
            <li>Notes, flashcards and quizzes for every chapter</li>
            <li>10 years of past-paper questions, sorted by chapter</li>
            <li>Your progress saved on every device</li>
          </ul>
        </div>
        <p className="text-sm text-muted">Your virtual learning partner</p>
      </div>
      <div className="flex items-center justify-center p-5">
        <div className="w-full max-w-[420px]">
          <div className="lg:hidden mb-8 flex justify-center">
            <Logo />
          </div>
          <div className="glass p-6 sm:p-8">
            <h2 className="display text-2xl font-bold">{premium ? "Sign in to unlock Premium" : "Welcome to StudyBuddy"}</h2>
            <p className="text-sm text-muted mt-1 mb-6">
              {premium
                ? "Sign in, or create a free account. Then message our tutor on WhatsApp to unlock StudyBuddy Premium."
                : phoneLogin
                  ? "Sign in, or create a free account. No email? Just use your mobile number."
                  : "Sign in, or create a free account to save your progress. Continue with Google works for both."}
            </p>
            {error && <p className="mb-4 rounded-xl bg-card-2 border border-lilac px-3 py-2 text-sm">Sign-in didn&apos;t work ({error}). Please try again.</p>}
            {isSupabaseConfigured ? (
              <LoginForm next={safeNext} initialMode={mode === "signup" ? "signup" : "signin"} phoneLogin={phoneLogin} />
            ) : (
              <p className="text-sm rounded-xl bg-card-2 border border-gold p-3">
                Supabase isn&apos;t configured yet. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
                <code>.env.local</code>.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
