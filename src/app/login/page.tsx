import { redirect } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { forgotPinWhatsAppLink, teacherWhatsAppLink } from "@/lib/config";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getViewer } from "@/lib/session";
import { PinLogin } from "./PinLogin";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string }> }) {
  const { next = "/home", mode } = await searchParams;
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/home";
  // Also right after logging in (the page refreshes): new students fill in "About you" first.
  const viewer = await getViewer();
  if (viewer) redirect(viewer.profile && !viewer.profile.onboarded ? `/onboarding?next=${encodeURIComponent(safeNext)}` : safeNext);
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
            <h2 className="display text-2xl font-bold">{premium ? "Log in to unlock Premium" : "Welcome to StudyBuddy"}</h2>
            <p className="text-sm text-muted mt-1 mb-6">
              {premium
                ? "Log in, or create a free account. Then message our tutor on WhatsApp to unlock StudyBuddy Premium."
                : "Just your name, your mobile number and a 4-digit PIN. No email needed."}
            </p>
            {isSupabaseConfigured ? (
              <PinLogin next={safeNext} initialMode={mode === "signup" ? "signup" : "login"} forgotLink={forgotPinWhatsAppLink()} />
            ) : (
              <p className="text-sm rounded-xl bg-card-2 border border-gold p-3">
                Supabase isn&apos;t configured yet. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
                <code>.env.local</code>.
              </p>
            )}
          </div>
          {/* Messaging the tutor needs no account. */}
          <a
            href={teacherWhatsAppLink()}
            target="_blank"
            rel="noreferrer"
            className="mt-4 flex items-center justify-center gap-2 text-sm text-muted hover:text-white"
          >
            <MessageCircle size={16} className="text-gold" /> Have a doubt? <span className="font-semibold text-lilac underline underline-offset-2">Ask our tutor on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
